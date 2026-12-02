// Runs once when the Next.js server starts. Starts background jobs (Node.js runtime only).
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { startUptimeScheduler } = await import("@/backend/services/uptime/scheduler");
    startUptimeScheduler();
  }
}
