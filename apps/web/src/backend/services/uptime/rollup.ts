import "server-only";
import { getDb, Prisma } from "@pingboard/db";

const DAY_MS = 86_400_000;
const RETENTION_DAYS = 30; // PRD: raw checks are kept 30 days
const DELETE_BATCH = 5000;

function percentile95(sorted: number[]): number | null {
  if (sorted.length === 0) return null;
  return sorted[Math.min(sorted.length - 1, Math.ceil(0.95 * sorted.length) - 1)] ?? null;
}

/** Aggregates one UTC day of raw checks into check_daily_stats (upsert, so re-running is safe). */
export async function rollupDay(day: Date): Promise<number> {
  const db = getDb();
  const start = new Date(Date.UTC(day.getUTCFullYear(), day.getUTCMonth(), day.getUTCDate()));
  const end = new Date(start.getTime() + DAY_MS);

  const rows = await db.check.findMany({
    where: { checkedAt: { gte: start, lt: end } },
    select: { monitorId: true, ok: true, responseMs: true },
  });
  const byMonitor = new Map<string, { total: number; failed: number; times: number[] }>();
  for (const r of rows) {
    const agg = byMonitor.get(r.monitorId) ?? { total: 0, failed: 0, times: [] };
    agg.total++;
    if (!r.ok) agg.failed++;
    if (r.responseMs !== null) agg.times.push(r.responseMs);
    byMonitor.set(r.monitorId, agg);
  }

  for (const [monitorId, agg] of byMonitor) {
    const times = agg.times.sort((a, b) => a - b);
    const data = {
      total: agg.total,
      failed: agg.failed,
      avgMs: times.length ? Math.round(times.reduce((a, b) => a + b, 0) / times.length) : null,
      p95Ms: percentile95(times),
      uptimePct: new Prisma.Decimal((((agg.total - agg.failed) / agg.total) * 100).toFixed(3)),
    };
    await db.checkDailyStat.upsert({
      where: { monitorId_day: { monitorId, day: start } },
      create: { monitorId, day: start, ...data },
      update: data,
    });
  }
  return byMonitor.size;
}

/** Deletes raw checks older than the retention window, in small batches to avoid long table locks. */
export async function pruneOldChecks(): Promise<number> {
  const cutoff = new Date(Date.now() - RETENTION_DAYS * DAY_MS);
  let deleted = 0;
  for (;;) {
    const n = await getDb().$executeRaw`DELETE FROM checks WHERE checked_at < ${cutoff} LIMIT ${DELETE_BATCH}`;
    deleted += n;
    if (n < DELETE_BATCH) return deleted;
  }
}

/**
 * stats.rollup (PRD: nightly 00:30 UTC): roll up every finished day still inside the retention
 * window (catches up after downtime), then prune old raw checks.
 */
export async function runNightlyRollup(): Promise<void> {
  const today = new Date();
  for (let back = RETENTION_DAYS; back >= 1; back--) {
    await rollupDay(new Date(today.getTime() - back * DAY_MS));
  }
  const pruned = await pruneOldChecks();
  console.log(`[rollup] daily stats updated, ${pruned} old checks pruned`);
}
