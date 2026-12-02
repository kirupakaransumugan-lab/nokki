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

/**
 * In-process scheduler (started once per server from src/instrumentation.ts):
 *  - every 15 s : uptime checks for due monitors
 *  - every 10 min: GitHub + Vercel/Netlify/Railway sync
 *  - daily after 00:30 UTC: rollups + pruning (stats.rollup) and SSL expiry (ssl.check)
 * Later (PRD section 6) this moves to the BullMQ worker so jobs run even when the web app sleeps.
 */
export function startUptimeScheduler(): void {
  if (g.uptimeTimer) return;

  let running = false;
  const tick = async () => {
    if (running) return; // previous tick still busy: skip instead of piling up
    running = true;
    await safely("uptime tick", async () => {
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
    });
    running = false;
  };

  const daily = async () => {
    const now = new Date();
    const today = now.toISOString().slice(0, 10);
    const afterHalfPast = now.getUTCHours() > 0 || now.getUTCMinutes() >= 30;
    if (!afterHalfPast || g.lastDailyRun === today) return;
    g.lastDailyRun = today;
    await safely("nightly rollup", runNightlyRollup);
    await safely("ssl check", runSslChecks);
    await safely("db backup", runDatabaseBackup); // no-op unless S3 is configured
  };

  g.uptimeTimer = setInterval(tick, TICK_MS);
  setInterval(() => void safely("integration sync", syncAllIntegrations), SYNC_MS);
  setInterval(() => void daily(), DAILY_CHECK_MS);
  void tick();
  void daily();
  console.log("[scheduler] started: checks 15s, sync 10min, rollup + SSL daily (00:30 UTC)");
}
