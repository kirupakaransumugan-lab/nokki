/**
 * PingBoard worker (README: apps/worker). Runs uptime checks, integration syncs, rollups, SSL checks and
 * backups on BullMQ + Valkey, so they keep running when the web app sleeps or restarts.
 * When this is deployed, set PINGBOARD_SCHEDULER=off on the web app so jobs don't run twice.
 *
 * Start: pnpm worker   (needs Valkey: pnpm db:up). Not part of `pnpm dev`, so jobs never run twice by accident.
 */
import { Queue, Worker, type Job } from "bullmq";
import { redisConnection } from "./lib/connection";
import { loadLocalEnv } from "./lib/env";
import { PROCESSORS } from "./jobs";
import { JOB_RETENTION, QUEUES, SCHEDULES, type JobName } from "./queues/schedules";

loadLocalEnv();
const connection = redisConnection();
const prefix = process.env.BULLMQ_PREFIX ?? "pingboard";

async function processJob(job: Job) {
  const run = PROCESSORS[job.name as JobName];
  if (!run) throw new Error(`Unknown job: ${job.name}`);
  const started = Date.now();
  const result = await run();
  if (job.name !== "uptime.check-due") console.log(`[worker] ${job.name} done in ${Date.now() - started} ms`);
  return result;
}

async function main() {
  const queues = QUEUES.map((name) => new Queue(name, { connection, prefix }));
  const byName = new Map(QUEUES.map((name, i) => [name, queues[i]!]));

  // Idempotent: re-running updates the schedule instead of adding duplicates.
  for (const s of SCHEDULES) {
    await byName.get(s.queue)!.upsertJobScheduler(s.id, s.repeat, { name: s.job, opts: JOB_RETENTION });
  }
  // Remove schedulers that were deleted from SCHEDULES in a newer version.
  // (BullMQ 5: a job scheduler's `key` is the id passed to upsertJobScheduler.)
  const wanted = new Set(SCHEDULES.map((s) => s.id));
  for (const q of queues) {
    for (const existing of await q.getJobSchedulers()) {
      if (existing.key && !wanted.has(existing.key)) await q.removeJobScheduler(existing.key);
    }
  }

  const workers = QUEUES.map((name) => {
    const w = new Worker(name, processJob, { connection, prefix, concurrency: 1 });
    w.on("failed", (job, err) => console.error(`[worker] ${job?.name ?? name} failed:`, err.message));
    w.on("error", (err) => console.error(`[worker] ${name} connection error:`, err.message));
    return w;
  });
  console.log(`[worker] started: ${SCHEDULES.map((s) => s.job).join(", ")}`);

  let stopping = false;
  const shutdown = async (signal: string) => {
    if (stopping) return;
    stopping = true;
    console.log(`[worker] ${signal}: finishing current jobs…`);
    await Promise.allSettled(workers.map((w) => w.close()));
    await Promise.allSettled(queues.map((q) => q.close()));
    const { getDb } = await import("@pingboard/db");
    await getDb().$disconnect().catch(() => {});
    process.exit(0);
  };
  process.on("SIGINT", () => void shutdown("SIGINT"));
  process.on("SIGTERM", () => void shutdown("SIGTERM"));
}

main().catch((err) => {
  console.error("[worker] failed to start:", err instanceof Error ? err.message : err);
  process.exit(1);
});
