import "server-only";
import { getDb } from "@pingboard/db";
import { runDatabaseBackup } from "@/backend/services/backups/backup";
import { syncAllIntegrations } from "@/backend/services/integrations/sync";
import { runCheck } from "./run-check";
import { runNightlyRollup } from "./rollup";
import { runSslChecks } from "./ssl";

const TICK_MS = 15_000;
const SYNC_MS = 10 * 60_000;
const DAILY_CHECK_MS = 10 * 60_000;
const BATCH_SIZE = 25;
const CONCURRENCY = 5;

const g = globalThis as unknown as { uptimeTimer?: ReturnType<typeof setInterval>; lastDailyRun?: string };

/** Runs a job and logs (never throws) so one failing job can't stop the scheduler. */
async function safely(name: string, job: () => Promise<unknown>) {
  try {
    await job();
  } catch (err) {
    console.error(`[scheduler] ${name} failed:`, err instanceof Error ? err.message : err);
  }
}

/** One uptime pass: checks every due monitor (BATCH_SIZE at a time, CONCURRENCY in parallel). */
export async function runDueChecks(): Promise<number> {
  // UTC_TIMESTAMP, not NOW(): Prisma stores UTC, NOW() would use the MySQL server's local timezone.
  const due = await getDb().$queryRaw<{ id: string }[]>`
    SELECT id FROM monitors
    WHERE status <> 'paused'
      AND (last_checked_at IS NULL OR last_checked_at <= UTC_TIMESTAMP(3) - INTERVAL interval_sec SECOND)
    ORDER BY last_checked_at ASC
    LIMIT ${BATCH_SIZE}`;
  for (let i = 0; i < due.length; i += CONCURRENCY) {
    await Promise.allSettled(due.slice(i, i + CONCURRENCY).map((row) => runCheck(row.id)));
  }
  return due.length;
}

/** Nightly maintenance, each step isolated: rollups + pruning, SSL expiry, DB backup (no-op unless S3 is set). */
export async function runDailyMaintenance(): Promise<void> {
  await safely("nightly rollup", runNightlyRollup);
  await safely("ssl check", runSslChecks);
  await safely("db backup", runDatabaseBackup);
}

/** Set PINGBOARD_SCHEDULER=off on the web app when apps/worker runs the jobs, so they don't run twice. */
export function inProcessSchedulerEnabled(): boolean {
  return (process.env.PINGBOARD_SCHEDULER ?? "on").toLowerCase() !== "off";
}

/**
 * In-process scheduler (started once per server from src/instrumentation.ts):
 *  - every 15 s : uptime checks for due monitors
 *  - every 10 min: GitHub + Vercel/Netlify/Railway sync
 *  - daily after 00:30 UTC: rollups + pruning (stats.rollup) and SSL expiry (ssl.check)
 * apps/worker runs the same jobs on BullMQ/Valkey, so they keep running when the web app sleeps;
 * deploy it and set PINGBOARD_SCHEDULER=off here.
 */
export function startUptimeScheduler(): void {
  if (g.uptimeTimer) return;

  let running = false;
  const tick = async () => {
    if (running) return; // previous tick still busy: skip instead of piling up
    running = true;
    await safely("uptime tick", runDueChecks);
    running = false;
  };

  const daily = async () => {
    const now = new Date();
    const today = now.toISOString().slice(0, 10);
    const afterHalfPast = now.getUTCHours() > 0 || now.getUTCMinutes() >= 30;
    if (!afterHalfPast || g.lastDailyRun === today) return;
    g.lastDailyRun = today;
    await runDailyMaintenance();
  };

  g.uptimeTimer = setInterval(tick, TICK_MS);
  setInterval(() => void safely("integration sync", syncAllIntegrations), SYNC_MS);
  setInterval(() => void daily(), DAILY_CHECK_MS);
  void tick();
  void daily();
  console.log("[scheduler] started: checks 15s, sync 10min, rollup + SSL daily (00:30 UTC)");
}
