import { runNightlyRollup } from "@/backend/services/uptime/rollup";

/** stats.rollup: daily uptime rollups and pruning of raw checks past retention. */
export async function rollup() {
  await runNightlyRollup();
  return { ok: true };
}
