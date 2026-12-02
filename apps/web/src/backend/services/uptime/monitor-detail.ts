import "server-only";
import { getDb } from "@pingboard/db";
import { ServiceError } from "@/backend/lib/errors/service-error";
import { dailyUptime, type DayBar } from "./daily";

export type ResponseRange = "24h" | "7d" | "30d";
export type ResponsePoint = { label: string; avg: number | null; p95: number | null };

const RANGE: Record<ResponseRange, { ms: number; bucketMs: number }> = {
  "24h": { ms: 86_400_000, bucketMs: 3_600_000 }, // hourly
  "7d": { ms: 7 * 86_400_000, bucketMs: 6 * 3_600_000 }, // every 6 h
  "30d": { ms: 30 * 86_400_000, bucketMs: 86_400_000 }, // daily
};

export function parseResponseRange(v: unknown): ResponseRange {
  return v === "7d" || v === "30d" ? v : "24h";
}

function percentile(sorted: number[], p: number) {
  if (sorted.length === 0) return null;
  return sorted[Math.min(sorted.length - 1, Math.ceil((p / 100) * sorted.length) - 1)] ?? null;
}

export async function getMonitorDetail(userId: string, id: string, range: ResponseRange) {
  const db = getDb();
  const monitor = await db.monitor.findFirst({ where: { id, userId } });
  if (!monitor) throw new ServiceError(404, "Monitor not found.");

  const { ms, bucketMs } = RANGE[range];
  const since = new Date(Date.now() - ms);

  const [strip, checks, recent, incidents, total30, ok30] = await Promise.all([
    dailyUptime([id], 90),
    db.check.findMany({ where: { monitorId: id, checkedAt: { gte: since } }, select: { checkedAt: true, responseMs: true }, orderBy: { checkedAt: "asc" } }),
    db.check.findMany({ where: { monitorId: id }, orderBy: { checkedAt: "desc" }, take: 20 }),
    db.incident.findMany({ where: { monitorId: id }, orderBy: { startedAt: "desc" }, take: 10 }),
    db.check.count({ where: { monitorId: id, checkedAt: { gte: new Date(Date.now() - 30 * 86_400_000) } } }),
    db.check.count({ where: { monitorId: id, ok: true, checkedAt: { gte: new Date(Date.now() - 30 * 86_400_000) } } }),
  ]);

  // Bucket response times and compute average + p95 per bucket.
  const bucketCount = Math.round(ms / bucketMs);
  const start = Date.now() - bucketCount * bucketMs;
  const buckets: number[][] = Array.from({ length: bucketCount }, () => []);
  for (const c of checks) {
    if (c.responseMs === null) continue;
    const idx = Math.min(bucketCount - 1, Math.floor((c.checkedAt.getTime() - start) / bucketMs));
    if (idx >= 0) buckets[idx]?.push(c.responseMs);
  }
  const series: ResponsePoint[] = buckets.map((values, i) => {
    const sorted = [...values].sort((a, b) => a - b);
    const at = new Date(start + i * bucketMs);
    return {
      label: range === "24h" ? at.toISOString().slice(11, 16) : at.toISOString().slice(5, 10),
      avg: sorted.length ? Math.round(sorted.reduce((a, b) => a + b, 0) / sorted.length) : null,
      p95: percentile(sorted, 95),
    };
  });

  return {
    monitor: {
      id: monitor.id,
      name: monitor.name,
      url: monitor.url,
      method: monitor.method,
      intervalSec: monitor.intervalSec,
      timeoutMs: monitor.timeoutMs,
      expectedStatus: monitor.expectedStatus,
      keyword: monitor.keyword,
      status: monitor.status,
      lastCheckedAt: monitor.lastCheckedAt?.toISOString() ?? null,
      sslExpiresAt: monitor.sslExpiresAt?.toISOString() ?? null,
    },
    uptime30d: total30 > 0 ? Math.round((ok30 / total30) * 10000) / 100 : null,
    strip: strip.get(id) ?? ([] as DayBar[]),
    series,
    recent: recent.map((c) => ({
      id: c.id.toString(),
      ok: c.ok,
      statusCode: c.statusCode,
      responseMs: c.responseMs,
      error: c.error,
      checkedAt: c.checkedAt.toISOString(),
    })),
    incidents: incidents.map((i) => ({
      id: i.id,
      cause: i.cause,
      startedAt: i.startedAt.toISOString(),
      resolvedAt: i.resolvedAt?.toISOString() ?? null,
    })),
  };
}
