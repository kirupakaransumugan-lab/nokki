import { runSslChecks } from "@/backend/services/uptime/ssl";

/** ssl.check: records certificate expiry dates and alerts before they expire. */
export async function sslCheck() {
  await runSslChecks();
  return { ok: true };
}
