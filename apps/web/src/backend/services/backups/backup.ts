import "server-only";
import { gzipSync } from "node:zlib";
import { getDb } from "@pingboard/db";
import { deleteOlderThan, putObject, s3Configured } from "@/backend/lib/storage/s3";

const KEEP_DAYS = 14; // PRD: db.backup keeps 14 days

/**
 * db.backup (PRD: nightly to S3). A gzipped JSON snapshot of every table, built with Prisma.
 * (The PRD mentions mysqldump; that binary usually isn't installed on Windows/serverless, so this
 * logical backup is used instead.) Raw `checks` are skipped: they're high-volume and pruned after
 * 30 days; their history lives in check_daily_stats, which IS included.
 * Contains password hashes and encrypted tokens, so the bucket must stay private (objects use SSE).
 */
export async function runDatabaseBackup(): Promise<{ key: string; bytes: number } | null> {
  if (!s3Configured()) return null;
  const db = getDb();

  const [users, projects, monitors, checkDailyStats, incidents, alertChannels, alertEvents, statusPages, statusPageMonitors, tasks, integrations, deployProjects, deployments, repositories, commitDailyStats, githubDailyStats] =
    await Promise.all([
      db.user.findMany(),
      db.project.findMany(),
      db.monitor.findMany(),
      db.checkDailyStat.findMany(),
      db.incident.findMany(),
      db.alertChannel.findMany(),
      db.alertEvent.findMany(),
      db.statusPage.findMany(),
      db.statusPageMonitor.findMany(),
      db.task.findMany(),
      db.integration.findMany(),
      db.deployProject.findMany(),
      db.deployment.findMany(),
      db.repository.findMany(),
      db.commitDailyStat.findMany(),
      (async () => db.githubDailyStat.findMany())().catch(() => []), // table added in 20261202020000; tolerate it missing
    ]);

  const snapshot = {
    createdAt: new Date().toISOString(),
    format: "pingboard-json-v1",
    tables: { users, projects, monitors, checkDailyStats, incidents, alertChannels, alertEvents, statusPages, statusPageMonitors, tasks, integrations, deployProjects, deployments, repositories, commitDailyStats, githubDailyStats },
  };
  // BigInt (github ids) isn't valid JSON: store as strings.
  const json = JSON.stringify(snapshot, (_k, v) => (typeof v === "bigint" ? v.toString() : v));
  const body = gzipSync(json);
  const key = `backups/pingboard-${snapshot.createdAt.replace(/[:.]/g, "-")}.json.gz`;

  await putObject(key, body, "application/gzip");
  const removed = await deleteOlderThan("backups/", KEEP_DAYS);
  console.log(`[backup] uploaded ${key} (${body.byteLength} bytes), removed ${removed} old backups`);
  return { key, bytes: body.byteLength };
}
