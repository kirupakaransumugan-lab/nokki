import type { JobName } from "../queues/schedules";

/**
 * Job name → processor. Imported lazily so starting the worker (and the tests) doesn't load
 * Prisma and the web services until a job actually runs.
 */
export const PROCESSORS: Record<JobName, () => Promise<unknown>> = {
  "uptime.check-due": async () => (await import("./uptime/check-due")).checkDue(),
  "integrations.sync": async () => (await import("./deploys/sync")).syncIntegrations(),
  "stats.rollup": async () => (await import("./stats/rollup")).rollup(),
  "ssl.check": async () => (await import("./ssl/check")).sslCheck(),
  "db.backup": async () => (await import("./backup/run")).backup(),
};
