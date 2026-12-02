/**
 * What runs when. Pure data (no Redis, no web code) so it's unit tested.
 * Each queue has concurrency 1: a slow uptime pass delays the next one instead of overlapping it.
 * Same cadence as the web app's in-process scheduler (apps/web/src/backend/services/uptime/scheduler.ts).
 */
export const QUEUES = ["uptime", "sync", "maintenance"] as const;
export type QueueName = (typeof QUEUES)[number];

export type JobName = "uptime.check-due" | "integrations.sync" | "stats.rollup" | "ssl.check" | "db.backup";

export type Schedule = {
  id: string;
  queue: QueueName;
  job: JobName;
  repeat: { every: number } | { pattern: string; tz: "UTC" };
};

export const SCHEDULES: readonly Schedule[] = [
  { id: "uptime-every-15s", queue: "uptime", job: "uptime.check-due", repeat: { every: 15_000 } },
  { id: "sync-every-10m", queue: "sync", job: "integrations.sync", repeat: { every: 10 * 60_000 } },
  // Nightly at 00:30 UTC (PRD), in this order: the rollup must finish before old raw checks are pruned.
  { id: "rollup-nightly", queue: "maintenance", job: "stats.rollup", repeat: { pattern: "30 0 * * *", tz: "UTC" } },
  { id: "ssl-nightly", queue: "maintenance", job: "ssl.check", repeat: { pattern: "35 0 * * *", tz: "UTC" } },
  { id: "backup-nightly", queue: "maintenance", job: "db.backup", repeat: { pattern: "45 0 * * *", tz: "UTC" } },
];

/** Keep a short history in Valkey so it doesn't grow forever. */
export const JOB_RETENTION = { removeOnComplete: { count: 200 }, removeOnFail: { count: 500 } } as const;
