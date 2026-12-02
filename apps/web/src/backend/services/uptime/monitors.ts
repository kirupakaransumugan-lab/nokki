import "server-only";
import { getDb } from "@pingboard/db";
import { ServiceError } from "@/backend/lib/errors/service-error";
import { assertPublicHttpUrl, UnsafeTargetError } from "@/backend/lib/net/public-target";
import { createMonitorSchema, updateMonitorSchema } from "@/backend/validators/monitor";
import { runCheck } from "./run-check";
import type { MonitorRow } from "./types";

const MAX_MONITORS_PER_USER = 20;
const DAY_MS = 86_400_000;

function fieldErrorsFrom(issues: { path: (string | number)[]; message: string }[]) {
  const errors: Record<string, string> = {};
  for (const issue of issues) errors[String(issue.path[0] ?? "form")] ??= issue.message;
  return errors;
}

/** Every query below is filtered by userId, so users can only ever touch their own monitors. */
async function getOwnedMonitor(userId: string, id: string) {
  const monitor = await getDb().monitor.findFirst({ where: { id, userId } });
  if (!monitor) throw new ServiceError(404, "Monitor not found.");
  return monitor;
}

export async function listMonitorsForUser(userId: string): Promise<MonitorRow[]> {
  const db = getDb();
  const monitors = await db.monitor.findMany({ where: { userId }, orderBy: { createdAt: "asc" } });
  if (monitors.length === 0) return [];

  const ids = monitors.map((m) => m.id);
  const since = new Date(Date.now() - 30 * DAY_MS);
  const [totals, oks, openIncidents, latest] = await Promise.all([
    db.check.groupBy({ by: ["monitorId"], where: { monitorId: { in: ids }, checkedAt: { gte: since } }, _count: { _all: true } }),
    db.check.groupBy({ by: ["monitorId"], where: { monitorId: { in: ids }, checkedAt: { gte: since }, ok: true }, _count: { _all: true } }),
    db.incident.findMany({ where: { monitorId: { in: ids }, resolvedAt: null }, select: { monitorId: true } }),
    Promise.all(
      ids.map((id) =>
        db.check.findFirst({ where: { monitorId: id }, orderBy: { checkedAt: "desc" }, select: { responseMs: true, error: true } }),
      ),
    ),
  ]);

  const totalBy = new Map(totals.map((t) => [t.monitorId, t._count._all]));
  const okBy = new Map(oks.map((t) => [t.monitorId, t._count._all]));
  const openSet = new Set(openIncidents.map((i) => i.monitorId));

  return monitors.map((m, i) => {
    const total = totalBy.get(m.id) ?? 0;
    return {
      id: m.id,
      name: m.name,
      url: m.url,
      method: m.method,
      intervalSec: m.intervalSec,
      status: m.status,
      lastCheckedAt: m.lastCheckedAt?.toISOString() ?? null,
      lastResponseMs: latest[i]?.responseMs ?? null,
      lastError: latest[i]?.error ?? null,
      uptime30d: total > 0 ? Math.round(((okBy.get(m.id) ?? 0) / total) * 10000) / 100 : null,
      hasOpenIncident: openSet.has(m.id),
    };
  });
}

export async function createMonitorForUser(userId: string, input: unknown) {
  const parsed = createMonitorSchema.safeParse(input);
  if (!parsed.success) {
    throw new ServiceError(400, "Please fix the highlighted fields.", fieldErrorsFrom(parsed.error.issues));
  }

  const db = getDb();
  if ((await db.monitor.count({ where: { userId } })) >= MAX_MONITORS_PER_USER) {
    throw new ServiceError(422, `You can have up to ${MAX_MONITORS_PER_USER} monitors.`);
  }

  try {
    await assertPublicHttpUrl(parsed.data.url);
  } catch (err) {
    const message = err instanceof UnsafeTargetError ? err.message : "That domain couldn't be found. Check the URL.";
    throw new ServiceError(400, message, { url: message });
  }

  const monitor = await db.monitor.create({ data: { ...parsed.data, userId } });
  // Run the first check right away so the user sees a real result immediately.
  await runCheck(monitor.id);
  return { id: monitor.id };
}

export async function setMonitorPaused(userId: string, id: string, input: unknown) {
  const parsed = updateMonitorSchema.safeParse(input);
  if (!parsed.success) throw new ServiceError(400, "Invalid update.");
  await getOwnedMonitor(userId, id);
  await getDb().monitor.update({
    where: { id },
    // Resuming sets "pending" with no last check, so the scheduler picks it up on its next tick.
    data: parsed.data.paused ? { status: "paused" } : { status: "pending", lastCheckedAt: null },
  });
}

export async function deleteMonitorForUser(userId: string, id: string) {
  await getOwnedMonitor(userId, id);
  await getDb().monitor.delete({ where: { id } }); // checks + incidents cascade
}

export async function checkMonitorNow(userId: string, id: string) {
  await getOwnedMonitor(userId, id);
  return runCheck(id);
}
