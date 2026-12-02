import { runDatabaseBackup } from "@/backend/services/backups/backup";

/** db.backup: gzipped JSON snapshot to S3 (skipped when S3 isn't configured). */
export async function backup() {
  return (await runDatabaseBackup()) ?? { skipped: "S3 not configured" };
}
