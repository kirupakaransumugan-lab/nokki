import "server-only";
import { z } from "zod";
import { getDb } from "@pingboard/db";
import { ServiceError } from "@/backend/lib/errors/service-error";
import { parseOrThrow } from "@/backend/lib/errors/zod";
import { dailyUptime, type DayBar } from "@/backend/services/uptime/daily";

const MAX_PAGES = 10;
const RESERVED_SLUGS = new Set(["admin", "api", "app", "login", "status", "www"]);

const slugRule = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9](?:[a-z0-9-]{1,58}[a-z0-9])$/, "3-60 characters: lowercase letters, numbers and dashes")
  .refine((s) => !RESERVED_SLUGS.has(s), "That address is reserved");

const createSchema = z.object({
  title: z.string().trim().min(1, "Give the page a title").max(120),
  slug: slugRule,
});

const updateSchema = z.object({
  title: z.string().trim().min(1, "Give the page a title").max(120),
  slug: slugRule,
  logoUrl: z
    .string()
    .trim()
    .max(500)
    .optional()
    .transform((v) => (v ? v : null))
    // https URL, or a logo uploaded to our S3 storage (served from /files/status-logos/...)
    .refine((v) => v === null || /^https:\/\//.test(v) || /^\/files\/status-logos\/[a-z0-9/_.-]+$/i.test(v), "Use an https:// image URL or upload a file"),
  isPublic: z.boolean(),
  monitors: z
    .array(z.object({ monitorId: z.string().min(1).max(25), displayName: z.string().trim().min(1).max(120) }))
    .max(50),
});

async function assertSlugFree(slug: string, exceptId?: string) {
  const taken = await getDb().statusPage.findUnique({ where: { slug }, select: { id: true } });
  if (taken && taken.id !== exceptId) throw new ServiceError(409, "That address is already taken.", { slug: "That address is already taken." });
}

async function getOwned(userId: string, id: string) {
  const page = await getDb().statusPage.findFirst({ where: { id, userId } });
  if (!page) throw new ServiceError(404, "Status page not found.");
  return page;
}

export async function listStatusPages(userId: string) {
  const pages = await getDb().statusPage.findMany({
    where: { userId },
    orderBy: { createdAt: "asc" },
    include: { _count: { select: { monitors: true } } },
  });
  return pages.map((p) => ({ id: p.id, title: p.title, slug: p.slug, isPublic: p.isPublic, monitorCount: p._count.monitors }));
}

export async function createStatusPage(userId: string, input: unknown) {
  const data = parseOrThrow(createSchema, input);
  if ((await getDb().statusPage.count({ where: { userId } })) >= MAX_PAGES) {
    throw new ServiceError(422, `You can have up to ${MAX_PAGES} status pages.`);
  }
  await assertSlugFree(data.slug);
  return getDb().statusPage.create({ data: { ...data, userId }, select: { id: true } });
}

export async function getStatusPageForEdit(userId: string, id: string) {
  const db = getDb();
  const page = await getOwned(userId, id);
  const [selected, monitors] = await Promise.all([
    db.statusPageMonitor.findMany({ where: { statusPageId: id }, orderBy: { sortOrder: "asc" } }),
    db.monitor.findMany({ where: { userId }, orderBy: { name: "asc" }, select: { id: true, name: true, status: true } }),
  ]);
  return {
    page: { id: page.id, title: page.title, slug: page.slug, logoUrl: page.logoUrl, isPublic: page.isPublic },
    selected: selected.map((s) => ({ monitorId: s.monitorId, displayName: s.displayName })),
    monitors,
  };
}

export async function updateStatusPage(userId: string, id: string, input: unknown) {
  const data = parseOrThrow(updateSchema, input);
  const db = getDb();
  await getOwned(userId, id);
  await assertSlugFree(data.slug, id);

  // Only the user's own monitors can be shown on their page.
  const ids = [...new Set(data.monitors.map((m) => m.monitorId))];
  const owned = await db.monitor.count({ where: { userId, id: { in: ids } } });
  if (owned !== ids.length) throw new ServiceError(400, "Pick only your own monitors.");

  await db.$transaction([
    db.statusPage.update({ where: { id }, data: { title: data.title, slug: data.slug, logoUrl: data.logoUrl, isPublic: data.isPublic } }),
    db.statusPageMonitor.deleteMany({ where: { statusPageId: id } }),
    db.statusPageMonitor.createMany({
      data: data.monitors
        .filter((m, i, all) => all.findIndex((x) => x.monitorId === m.monitorId) === i)
        .map((m, i) => ({ statusPageId: id, monitorId: m.monitorId, displayName: m.displayName, sortOrder: i })),
    }),
  ]);
}

export async function deleteStatusPage(userId: string, id: string) {
  await getOwned(userId, id);
  await getDb().statusPage.delete({ where: { id } });
}

export type PublicStatus = "operational" | "degraded" | "outage" | "unknown";

/** Data for the public page /s/[slug]. Exposes only display names, statuses and history, never URLs. */
export async function getPublicStatusPage(slug: string) {
  const db = getDb();
  const page = await db.statusPage.findUnique({
    where: { slug },
    include: { monitors: { orderBy: { sortOrder: "asc" }, include: { monitor: { select: { id: true, status: true } } } } },
  });
  if (!page || !page.isPublic) return null;

  const ids = page.monitors.map((m) => m.monitorId);
  const [bars, incidents] = await Promise.all([
    dailyUptime(ids, 90),
    db.incident.findMany({
      where: { monitorId: { in: ids }, startedAt: { gte: new Date(Date.now() - 30 * 86_400_000) } },
      orderBy: { startedAt: "desc" },
      take: 20,
    }),
  ]);

  const nameById = new Map(page.monitors.map((m) => [m.monitorId, m.displayName]));
  const services = page.monitors.map((m) => {
    const days = bars.get(m.monitorId) ?? ([] as DayBar[]);
    const measured = days.filter((d) => d.pct !== null);
    const avg = measured.length ? measured.reduce((a, d) => a + (d.pct ?? 0), 0) / measured.length : null;
    return { name: m.displayName, status: m.monitor.status, days, uptime90d: avg === null ? null : Math.round(avg * 100) / 100 };
  });

  const statuses = services.map((s) => s.status);
  const overall: PublicStatus =
    statuses.length === 0
      ? "unknown"
      : statuses.includes("down")
        ? "outage"
        : statuses.includes("degraded")
          ? "degraded"
          : statuses.every((s) => s === "up")
            ? "operational"
            : "unknown";

  return {
    title: page.title,
    logoUrl: page.logoUrl,
    overall,
    services,
    incidents: incidents.map((i) => ({
      id: i.id,
      service: nameById.get(i.monitorId) ?? "Service",
      startedAt: i.startedAt.toISOString(),
      resolvedAt: i.resolvedAt?.toISOString() ?? null,
    })),
  };
}

/** README badge data: 30-day uptime + current status for one monitor (id is unguessable). */
export async function getBadgeData(monitorId: string) {
  const db = getDb();
  const monitor = await db.monitor.findUnique({ where: { id: monitorId }, select: { status: true } });
  if (!monitor) return null;
  const since = new Date(Date.now() - 30 * 86_400_000);
  const [total, ok] = await Promise.all([
    db.check.count({ where: { monitorId, checkedAt: { gte: since } } }),
    db.check.count({ where: { monitorId, ok: true, checkedAt: { gte: since } } }),
  ]);
  return { status: monitor.status, uptime: total > 0 ? Math.round((ok / total) * 10000) / 100 : null };
}
