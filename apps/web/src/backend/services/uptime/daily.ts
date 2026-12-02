import "server-only";
import { getDb, Prisma } from "@pingboard/db";

const DAY_MS = 86_400_000;

export type DayBar = { day: string; pct: number | null };

/**
 * Daily uptime % per monitor for the last `days` days.
 * Raw checks are used where they still exist (last 30 days, includes today);
 * older days come from the nightly rollup table check_daily_stats.
 */
export async function dailyUptime(monitorIds: string[], days: number): Promise<Map<string, DayBar[]>> {
  const result = new Map<string, DayBar[]>();
  if (monitorIds.length === 0) return result;

  const since = new Date(Date.now() - (days - 1) * DAY_MS);
  since.setUTCHours(0, 0, 0, 0);

  const [raw, rolled] = await Promise.all([
    getDb().$queryRaw<{ monitorId: string; day: Date | string; total: bigint; okCount: unknown }[]>`
      SELECT monitor_id AS monitorId, DATE(checked_at) AS day, COUNT(*) AS total, SUM(ok) AS okCount
      FROM checks
      WHERE monitor_id IN (${Prisma.join(monitorIds)}) AND checked_at >= ${since}
      GROUP BY monitor_id, DATE(checked_at)`,
    getDb().checkDailyStat.findMany({
      where: { monitorId: { in: monitorIds }, day: { gte: since } },
      select: { monitorId: true, day: true, uptimePct: true },
    }),
  ]);

  const byKey = new Map<string, number>();
  for (const r of rolled) byKey.set(`${r.monitorId}|${r.day.toISOString().slice(0, 10)}`, Number(r.uptimePct));
  // Raw data wins (it's the most up to date, e.g. for today).
  for (const r of raw) {
    byKey.set(`${r.monitorId}|${new Date(r.day).toISOString().slice(0, 10)}`, (Number(r.okCount) / Number(r.total)) * 100);
  }

  const dayKeys = Array.from({ length: days }, (_, i) => new Date(since.getTime() + i * DAY_MS).toISOString().slice(0, 10));
  for (const id of monitorIds) {
    result.set(
      id,
      dayKeys.map((day) => {
        const pct = byKey.get(`${id}|${day}`);
        return { day, pct: pct === undefined ? null : Math.round(pct * 100) / 100 };
      }),
    );
  }
  return result;
}
