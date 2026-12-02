import type { ConnectionOptions } from "bullmq";

/**
 * Valkey/Redis connection for BullMQ, from REDIS_URL (default: the docker-compose Valkey on localhost:6379).
 * maxRetriesPerRequest must be null for BullMQ workers (blocking commands).
 */
export function redisConnection(url = process.env.REDIS_URL ?? "redis://127.0.0.1:6379"): ConnectionOptions {
  const u = new URL(url);
  if (u.protocol !== "redis:" && u.protocol !== "rediss:") throw new Error("REDIS_URL must start with redis:// or rediss://");
  return {
    host: u.hostname,
    port: Number(u.port || 6379),
    username: u.username ? decodeURIComponent(u.username) : undefined,
    password: u.password ? decodeURIComponent(u.password) : undefined,
    db: u.pathname.length > 1 ? Number(u.pathname.slice(1)) : 0,
    tls: u.protocol === "rediss:" ? {} : undefined,
    maxRetriesPerRequest: null,
  };
}
