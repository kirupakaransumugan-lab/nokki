// Runs once when the Next.js server starts. Starts background jobs (Node.js runtime only),
// unless apps/worker runs them (PINGBOARD_SCHEDULER=off).
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { inProcessSchedulerEnabled, startUptimeScheduler } = await import("@/backend/services/uptime/scheduler");
    if (inProcessSchedulerEnabled()) startUptimeScheduler();
    else console.log("[scheduler] off (PINGBOARD_SCHEDULER=off): background jobs run in apps/worker");
  }
}
