import "server-only";
import { getDb } from "@pingboard/db";
import { ServiceError } from "@/backend/lib/errors/service-error";

export type IncidentFilter = "open" | "resolved" | "all";

export type IncidentRow = {
  id: string;
  monitorId: string;
  monitorName: string;
  monitorUrl: string;
  cause: string;
  startedAt: string;
  resolvedAt: string | null;
  durationMs: number;
  taskCount: number;
};

export async function listIncidents(userId: string, filter: IncidentFilter) {
  const db = getDb();
  const base = { monitor: { userId } };
  const [rows, open, resolved] = await Promise.all([
    db.incident.findMany({
      where: { ...base, ...(filter === "open" ? { resolvedAt: null } : filter === "resolved" ? { resolvedAt: { not: null } } : {}) },
      orderBy: { startedAt: "desc" },
      take: 100,
      include: { monitor: { select: { id: true, name: true, url: true } }, _count: { select: { tasks: true } } },
    }),
    db.incident.count({ where: { ...base, resolvedAt: null } }),
    db.incident.count({ where: { ...base, resolvedAt: { not: null } } }),
  ]);
  const now = Date.now();
  const incidents: IncidentRow[] = rows.map((i) => ({
    id: i.id,
    monitorId: i.monitor.id,
    monitorName: i.monitor.name,
    monitorUrl: i.monitor.url,
    cause: i.cause,
    startedAt: i.startedAt.toISOString(),
    resolvedAt: i.resolvedAt?.toISOString() ?? null,
    durationMs: (i.resolvedAt?.getTime() ?? now) - i.startedAt.getTime(),
    taskCount: i._count.tasks,
  }));
  return { incidents, counts: { open, resolved, all: open + resolved } };
}

export type TimelineEvent = {
  at: string;
  kind: "check_ok" | "check_fail" | "opened" | "resolved" | "alert_ok" | "alert_fail";
  text: string;
};

export async function getIncidentDetail(userId: string, id: string) {
  const db = getDb();
  const incident = await db.incident.findFirst({
    where: { id, monitor: { userId } },
    include: {
      monitor: { select: { id: true, name: true, url: true } },
      tasks: { select: { id: true, title: true, isDone: true }, orderBy: { createdAt: "asc" } },
      alertEvents: { include: { channel: { select: { type: true } } }, orderBy: { sentAt: "asc" } },
    },
  });
  if (!incident) throw new ServiceError(404, "Incident not found.");

  // Checks from 10 minutes before the outage until 10 minutes after it ended (or now).
  const from = new Date(incident.startedAt.getTime() - 10 * 60_000);
  const to = new Date((incident.resolvedAt?.getTime() ?? Date.now()) + 10 * 60_000);
  const checks = await db.check.findMany({
    where: { monitorId: incident.monitorId, checkedAt: { gte: from, lte: to } },
    orderBy: { checkedAt: "asc" },
    take: 300,
  });

  const events: TimelineEvent[] = [
    ...checks.map((c) => ({
      at: c.checkedAt.toISOString(),
      kind: (c.ok ? "check_ok" : "check_fail") as TimelineEvent["kind"],
      text: c.ok ? `Check passed (${c.statusCode ?? "?"}, ${c.responseMs ?? "?"} ms)` : `Check failed: ${c.error ?? "unknown error"}`,
    })),
    { at: incident.startedAt.toISOString(), kind: "opened" as const, text: `Incident opened: ${incident.cause}` },
    ...(incident.resolvedAt ? [{ at: incident.resolvedAt.toISOString(), kind: "resolved" as const, text: "Incident resolved" }] : []),
    ...incident.alertEvents.map((a) => ({
      at: a.sentAt.toISOString(),
      kind: (a.success ? "alert_ok" : "alert_fail") as TimelineEvent["kind"],
      text: `${a.kind === "down" ? "Down" : "Recovery"} alert via ${a.channel.type}${a.success ? " sent" : ` failed: ${a.error ?? ""}`}`,
    })),
  ].sort((a, b) => a.at.localeCompare(b.at));

  return {
    id: incident.id,
    cause: incident.cause,
    startedAt: incident.startedAt.toISOString(),
    resolvedAt: incident.resolvedAt?.toISOString() ?? null,
    durationMs: (incident.resolvedAt?.getTime() ?? Date.now()) - incident.startedAt.getTime(),
    monitor: incident.monitor,
    tasks: incident.tasks,
    events,
  };
}
