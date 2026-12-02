import { runDueChecks } from "@/backend/services/uptime/scheduler";

/** uptime.check-due: checks every monitor whose interval has passed (opens/closes incidents, sends alerts). */
export async function checkDue() {
  return { checked: await runDueChecks() };
}
