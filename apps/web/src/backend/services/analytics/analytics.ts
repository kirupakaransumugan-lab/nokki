import "server-only";
import { getDb } from "@pingboard/db";

const DAY_MS = 86_400_000;

export type AnalyticsRange = "7d" | "30d" | "90d";
export function parseAnalyticsRange(v: unknown): AnalyticsRange {
  return v === "7d" || v === "90d" ? v : "30d";
}

export type DayPoint = { label: string; a: number; b: number };

/** Analytics page: daily series for deploys, uptime, response time, incidents and tasks. */
export async function getAnalytics(userId: string, range: AnalyticsRange) {
  const db = getDb();
  const days = range === "7d" ? 7 : range === "90d" ? 90 : 30;
  const since = new Date(Date.now() - (days - 1) * DAY_MS);
  since.setUTCHours(0, 0, 0, 0);
  const keys = Array.from({ length: days }, (_, i) => new Date(since.getTime() + i * DAY_MS).toISOString().slice(0, 10));
  const dayOf = (d: Date) => d.toISOString().slice(0, 10);

  const [checkDays, deploys, incidents, tasksDone, tasksCreated] = await Promise.all([
    db.$queryRaw<{ day: Date | string; total: bigint; okCount: unknown; avgMs: unknown }[]>`
      SELECT DATE(c.checked_at) AS day, COUNT(*) AS total, SUM(c.ok) AS okCount, AVG(c.response_ms) AS avgMs
      FROM checks c JOIN monitors m ON m.id = c.monitor_id
      WHERE m.user_id = ${userId} AND c.checked_at >= ${since}
      GROUP BY DATE(c.checked_at)`,
    db.deployment.findMany({
      where: { project: { integration: { userId } }, createdAt: { gte: since } },
      select: { createdAt: true, status: true },
    }),
    db.incident.findMany({ where: { monitor: { userId }, startedAt: { gte: since } }, select: { startedAt: true, resolvedAt: true } }),
    db.task.findMany({ where: { userId, completedAt: { gte: since } }, select: { completedAt: true } }),
    db.task.findMany({ where: { userId, createdAt: { gte: since } }, select: { createdAt: true } }),
  ]);

  const checksByDay = new Map(checkDays.map((r) => [new Date(r.day).toISOString().slice(0, 10), r]));
  const count = <T>(items: T[], getDay: (t: T) => string | null, day: string) => items.filter((i) => getDay(i) === day).length;

  const uptime = keys.map((day) => {
    const r = checksByDay.get(day);
    return { label: day.slice(5), value: r ? Math.round((Number(r.okCount) / Number(r.total)) * 10000) / 100 : null };
  });
  const response = keys.map((day) => {
    const r = checksByDay.get(day);
    return { label: day.slice(5), value: r && r.avgMs !== null ? Math.round(Number(r.avgMs)) : null };
  });
  const deploySeries: DayPoint[] = keys.map((day) => ({
    label: day.slice(5),
    a: deploys.filter((d) => dayOf(d.createdAt) === day && d.status === "ready").length,
    b: deploys.filter((d) => dayOf(d.createdAt) === day && (d.status === "error" || d.status === "canceled")).length,
  }));
  const taskSeries: DayPoint[] = keys.map((day) => ({
    label: day.slice(5),
    a: count(tasksDone, (t) => (t.completedAt ? dayOf(t.completedAt) : null), day),
    b: count(tasksCreated, (t) => dayOf(t.createdAt), day),
  }));
  const incidentSeries: DayPoint[] = keys.map((day) => ({
    label: day.slice(5),
    a: count(incidents, (i) => dayOf(i.startedAt), day),
    b: 0,
  }));

  const totalChecks = checkDays.reduce((n, r) => n + Number(r.total), 0);
  const okChecks = checkDays.reduce((n, r) => n + Number(r.okCount), 0);
  const downMs = incidents.reduce((n, i) => n + ((i.resolvedAt?.getTime() ?? Date.now()) - i.startedAt.getTime()), 0);

  return {
    range,
    totals: {
      uptimePct: totalChecks ? Math.round((okChecks / totalChecks) * 10000) / 100 : null,
      checks: totalChecks,
      deploys: deploys.length,
      failedDeploys: deploys.filter((d) => d.status === "error").length,
      incidents: incidents.length,
      downtimeMinutes: Math.round(downMs / 60_000),
      tasksDone: tasksDone.length,
    },
    uptime,
    response,
    deploys: deploySeries,
    tasks: taskSeries,
    incidents: incidentSeries,
  };
}
