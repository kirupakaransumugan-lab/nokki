/**
 * In-memory sliding-window rate limiter (PRD: per-user/IP limits on sensitive endpoints).
 * Works per server process; when the app runs on several instances, swap the Map for Valkey/Redis.
 */
const hits = new Map<string, number[]>();
const MAX_KEYS = 10_000;

export type RateLimitResult = { ok: boolean; retryAfterSec: number };

export function rateLimit(key: string, limit: number, windowMs: number, now = Date.now()): RateLimitResult {
  const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  if (recent.length >= limit) {
    hits.set(key, recent);
    const retryAfterSec = Math.max(1, Math.ceil((windowMs - (now - recent[0]!)) / 1000));
    return { ok: false, retryAfterSec };
  }
  recent.push(now);
  hits.set(key, recent);
  if (hits.size > MAX_KEYS) {
    // Drop the oldest keys so the map can't grow without bound.
    for (const k of [...hits.keys()].slice(0, hits.size - MAX_KEYS)) hits.delete(k);
  }
  return { ok: true, retryAfterSec: 0 };
}

/** Client IP from proxy headers (Vercel/Railway set x-forwarded-for), falling back to "local". */
export function clientIp(headers: Headers | undefined | null): string {
  const forwarded = headers?.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || headers?.get("x-real-ip") || "local";
}

/** For tests. */
export function resetRateLimits() {
  hits.clear();
}
