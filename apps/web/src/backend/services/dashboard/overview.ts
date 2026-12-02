import "server-only";
import { getDb } from "@pingboard/db";
import type { DashboardOverview, DeployStatus, HeatmapWeek, ProjectHealth, RangeKey, Trend } from "./types";

const DAY_MS = 86_400_000;
const HEATMAP_WEEKS = 30;

export const RANGES: Record<RangeKey, { days: number; label: string }> = {
  "24h": { days: 1, label: "last 24 hours" },
  "7d": { days: 7, label: "last 7 days" },
  "30d": { days: 30, label: "last 30 days" },
  "90d": { days: 90, label: "last 90 days" },
};

export function parseRange(value: unknown): RangeKey {
  return typeof value === "string" && value in RANGES ? (value as RangeKey) : "30d";
}

// ---------- trend helpers ----------

function percentTrend(current: number, previous: number): Trend {
  if (previous === 0) return null;
  const pct = Math.round(((current - previous) / previous) * 100);
  return { value: `${pct >= 0 ? "+" : ""}${pct}%`, direction: pct >= 0 ? "up" : "down" };
}

function pointsTrend(current: number | null, previous: number | null): Trend {
  if (current === null || previous === null) return null;
  const diff = Math.round((current - previous) * 100) / 100;
  return { value: `${diff >= 0 ? "+" : ""}${diff}%`, direction: diff >= 0 ? "up" : "down" };
}

/** Stats tables store whole days, so a "since" filter must start at midnight UTC to include that day. */
const startOfUtcDay = (d: Date) => new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));

const toNumber =(v: unknown) => Number(v ?? 0);
const pct = (ok: number, total: number) => (total > 0 ? Math.round((ok / total) * 10000) / 100 : null);

// ---------- queries (all scoped to userId) ----------

async function uptimeBetween(userId: string, from: Date, to: Date): Promise<number | null> {
  const [row] = await getDb().$queryRaw<{ total: bigint; okCount: unknown }[]>`
    SELECT COUNT(*) AS total, COALESCE(SUM(c.ok), 0) AS okCount
    FROM checks c JOIN monitors m ON m.id = c.monitor_id
    WHERE m.user_id = ${userId} AND c.checked_at >= ${from} AND c.checked_at < ${to}`;
  return pct(toNumber(row?.okCount), toNumber(row?.total));
}

async function commitsByDay(userId: string, from: Date): Promise<Map<string, number>> {
  const rows = await getDb().$queryRaw<{ day: Date; commits: unknown }[]>`
    SELECT s.day AS day, SUM(s.commits) AS commits
    FROM commit_daily_stats s JOIN repositories r ON r.id = s.repository_id
    WHERE r.user_id = ${userId} AND s.day >= ${from}
    GROUP BY s.day`;
  return new Map(rows.map((r) => [new Date(r.day).toISOString().slice(0, 10), toNumber(r.commits)]));
}

function buildHeatmap(byDay: Map<string, number>, now: Date): HeatmapWeek[] {
  const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  start.setUTCDate(start.getUTCDate() - start.getUTCDay() - (HEATMAP_WEEKS - 1) * 7);
  const max = Math.max(0, ...byDay.values());

  return Array.from({ length: HEATMAP_WEEKS }, (_, w) => {
    const weekStart = new Date(start.getTime() + w * 7 * DAY_MS);
    const levels = Array.from({ length: 7 }, (_, d) => {
      const day = new Date(weekStart.getTime() + d * DAY_MS).toISOString().slice(0, 10);
      const count = byDay.get(day) ?? 0;
      // 0 = none; otherwise 1-4 relative to the busiest day
      return count === 0 || max === 0 ? 0 : Math.max(1, Math.ceil((count / max) * 4));
    });
    return { start: weekStart.toISOString().slice(0, 10), levels };
  });
}

function sumSince(byDay: Map<string, number>, from: Date, to?: Date): number {
  const fromKey = from.toISOString().slice(0, 10);
  const toKey = to?.toISOString().slice(0, 10);
  let total = 0;
  for (const [day, count] of byDay) if (day >= fromKey && (!toKey || day < toKey)) total += count;
  return total;
}

const DEPLOY_STATUS: Record<string, DeployStatus> = {
  ready: "ready",
  queued: "building",
  building: "building",
  error: "error",
  canceled: "error",
};

const HEALTH: Record<string, ProjectHealth | undefined> = {
  up: "healthy",
  degraded: "degraded",
  down: "down",
  paused: "paused",
  pending: "pending",
};

/** Everything the Overview dashboard shows, from the database. Empty accounts get zeros and empty lists. */
export async function getDashboardOverview(userId: string, range: RangeKey): Promise<DashboardOverview> {
  const db = getDb();
  const now = new Date();
  const { days, label } = RANGES[range];
  const since = new Date(now.getTime() - days * DAY_MS);
  const prevSince = new Date(since.getTime() - days * DAY_MS);
  const heatmapFrom = new Date(now.getTime() - (HEATMAP_WEEKS * 7 + 7) * DAY_MS);
  const byUser = { project: { integration: { userId } } };

  const [
    user,
    repoCount,
    projectCount,
    projectsNew,
    deploysNow,
    deploysPrev,
    uptimeNow,
    uptimePrev,
    openTasks,
    tasksDone,
    commitDays,
    issues,
    monitorStatuses,
    integrationCount,
    prStats,
    latestDeploys,
    projects,
  ] = await Promise.all([
    db.user.findUnique({ where: { id: userId }, select: { githubLogin: true } }),
    db.repository.count({ where: { userId } }),
    db.project.count({ where: { userId, status: "active" } }),
    db.project.count({ where: { userId, createdAt: { gte: since } } }),
    db.deployment.count({ where: { ...byUser, createdAt: { gte: since } } }),
    db.deployment.count({ where: { ...byUser, createdAt: { gte: prevSince, lt: since } } }),
    uptimeBetween(userId, since, now),
    uptimeBetween(userId, prevSince, since),
    db.task.count({ where: { userId, isDone: false } }),
    db.task.count({ where: { userId, isDone: true, completedAt: { gte: since } } }),
    commitsByDay(userId, new Date(Math.min(heatmapFrom.getTime(), prevSince.getTime()))),
    db.repository.aggregate({ where: { userId }, _sum: { openIssues: true } }),
    db.monitor.groupBy({ by: ["status"], where: { userId }, _count: { _all: true } }),
    db.integration.count({ where: { userId } }),
    // Until the github_daily_stats migration is applied (and the server restarted with the new Prisma client),
    // show "—" instead of failing the whole dashboard. The async wrapper also catches a synchronous TypeError.
    (async () =>
      db.githubDailyStat.aggregate({
        where: { userId, day: { gte: startOfUtcDay(since) } },
        _sum: { pullRequests: true, codeReviews: true },
      }))().catch((err) => {
        console.error("[dashboard] PR stats unavailable (is the github_daily_stats migration applied?):", err instanceof Error ? err.message : err);
        return null;
      }),
    db.deployment.findMany({
      where: byUser,
      orderBy: { createdAt: "desc" },
      take: 3,
      select: {
        id: true,
        status: true,
        createdAt: true,
        url: true,
        project: { select: { name: true, integration: { select: { provider: true } } } },
      },
    }),
    db.project.findMany({
      where: { userId, status: "active" },
      orderBy: { updatedAt: "desc" },
      take: 3,
      select: { id: true, name: true, type: true, icon: true, monitor: { select: { id: true, status: true } } },
    }),
  ]);

  const statusCount = (s: string) => monitorStatuses.find((m) => m.status === s)?._count._all ?? 0;
  const monitorCount = monitorStatuses.reduce((n, m) => n + m._count._all, 0);
  const commitsNow = sumSince(commitDays, since);
  const commitsPrev = sumSince(commitDays, prevSince, since);

  return {
    range,
    rangeLabel: label,
    stats: [
      {
        key: "projects",
        label: "Projects",
        value: String(projectCount),
        trend: projectsNew > 0 ? { value: `+${projectsNew}`, direction: "up" } : null,
      },
      { key: "deployments", label: "Deployments", value: String(deploysNow), trend: percentTrend(deploysNow, deploysPrev) },
      {
        key: "uptime",
        label: "Uptime",
        value: uptimeNow === null ? "—" : `${uptimeNow}%`,
        trend: pointsTrend(uptimeNow, uptimePrev),
      },
      {
        key: "tasks",
        label: "Open Tasks",
        value: String(openTasks),
        trend: tasksDone > 0 ? { value: `${tasksDone} done`, direction: "up" } : null,
      },
    ],
    github: {
      connected: repoCount > 0,
      githubLogin: user?.githubLogin ?? null,
      contributions: commitsNow,
      trend: percentTrend(commitsNow, commitsPrev),
      weeks: buildHeatmap(commitDays, now),
      totals: {
        commits: commitsNow,
        // null (shown as "—") until GitHub is connected; 0 is a real "none in this period"
        pullRequests: repoCount > 0 && prStats ? (prStats._sum.pullRequests ?? 0) : null,
        issues: issues._sum.openIssues ?? 0,
        codeReviews: repoCount > 0 && prStats ? (prStats._sum.codeReviews ?? 0) : null,
      },
    },
    uptime: {
      monitorCount,
      overallPct: uptimeNow,
      operational: statusCount("up"),
      degraded: statusCount("degraded"),
      down: statusCount("down"),
    },
    hasIntegrations: integrationCount > 0,
    deployments: latestDeploys.map((d) => ({
      id: d.id,
      project: d.project.name,
      provider: d.project.integration.provider,
      status: DEPLOY_STATUS[d.status] ?? "building",
      deployedAt: d.createdAt.toISOString(),
      url: d.url,
    })),
    projects: projects.map((p) => ({
      id: p.id,
      name: p.name,
      type: p.type,
      icon: p.icon,
      health: HEALTH[p.monitor?.status ?? ""] ?? null,
      monitorId: p.monitor?.id ?? null,
    })),
  };
}
