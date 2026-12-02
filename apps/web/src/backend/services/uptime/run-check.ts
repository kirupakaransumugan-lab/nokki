import "server-only";
import { getDb, type Monitor, type MonitorStatus } from "@pingboard/db";
import { assertPublicHttpUrl, UnsafeTargetError } from "@/backend/lib/net/public-target";
import { notifyIncident } from "@/backend/services/alerts/notify";

const MAX_REDIRECTS = 5;
const MAX_BODY_BYTES = 1_000_000; // keyword search reads at most 1 MB
/** PRD F-06: two consecutive failures open an incident; the first success closes it. */
const FAILURES_TO_OPEN_INCIDENT = 2;

type Outcome = { ok: boolean; statusCode: number | null; responseMs: number | null; error: string | null };

async function readLimited(res: Response): Promise<string> {
  if (!res.body) return "";
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let text = "";
  let bytes = 0;
  while (bytes < MAX_BODY_BYTES) {
    const { done, value } = await reader.read();
    if (done) break;
    bytes += value.byteLength;
    text += decoder.decode(value, { stream: true });
  }
  await reader.cancel().catch(() => {});
  return text;
}

/** Turns low-level network errors into short messages people understand. */
function describeError(err: unknown, timeoutMs: number): string {
  if (err instanceof UnsafeTargetError) return err.message;
  const e = err as { name?: string; code?: string; message?: string; cause?: { code?: string; message?: string } };
  if (e.name === "TimeoutError" || e.name === "AbortError") return `Timed out after ${timeoutMs} ms`;
  const code = e.code ?? e.cause?.code ?? "";
  if (code === "ENOTFOUND" || code === "EAI_AGAIN") return "DNS lookup failed (domain not found)";
  if (code === "ECONNREFUSED") return "Connection refused";
  if (code === "ECONNRESET") return "Connection reset by the server";
  if (code.includes("CERT") || code.startsWith("ERR_TLS") || code.startsWith("ERR_SSL")) return "SSL certificate error";
  return (e.cause?.message ?? e.message ?? "Request failed").slice(0, 255);
}

async function probe(m: Monitor): Promise<Outcome> {
  const started = performance.now();
  try {
    let url = await assertPublicHttpUrl(m.url);
    let res: Response;

    // Follow redirects manually so every hop is checked against private addresses.
    for (let hop = 0; ; hop++) {
      res = await fetch(url, {
        method: m.method,
        redirect: "manual",
        cache: "no-store",
        signal: AbortSignal.timeout(m.timeoutMs),
        headers: { "user-agent": "PingBoard-Uptime/1.0" },
      });
      const location = res.headers.get("location");
      if (res.status >= 300 && res.status < 400 && location && hop < MAX_REDIRECTS) {
        await res.body?.cancel();
        url = await assertPublicHttpUrl(new URL(location, url).toString());
        continue;
      }
      break;
    }

    const responseMs = Math.round(performance.now() - started);
    if (res.status !== m.expectedStatus) {
      await res.body?.cancel();
      return { ok: false, statusCode: res.status, responseMs, error: `Expected HTTP ${m.expectedStatus}, got ${res.status}` };
    }
    if (m.keyword && m.method !== "HEAD") {
      const body = await readLimited(res);
      if (!body.includes(m.keyword)) {
        return { ok: false, statusCode: res.status, responseMs, error: `Keyword "${m.keyword.slice(0, 60)}" not found` };
      }
    } else {
      await res.body?.cancel();
    }
    return { ok: true, statusCode: res.status, responseMs, error: null };
  } catch (err) {
    return { ok: false, statusCode: null, responseMs: null, error: describeError(err, m.timeoutMs) };
  }
}

export type CheckResult = Outcome & { status: MonitorStatus };

/** Runs one check: fetch, save the result, open/resolve incidents, update the monitor's status. */
export async function runCheck(monitorId: string): Promise<CheckResult | null> {
  const db = getDb();
  const monitor = await db.monitor.findUnique({ where: { id: monitorId } });
  if (!monitor) return null;

  const outcome = await probe(monitor);
  const now = new Date();
  let alert: { incidentId: string; kind: "down" | "up" } | null = null;

  const result = await db.$transaction(async (tx) => {
    await tx.check.create({ data: { monitorId, ...outcome, checkedAt: now } });
    const open = await tx.incident.findFirst({ where: { monitorId, resolvedAt: null } });

    let status: MonitorStatus;
    if (outcome.ok) {
      if (open) {
        await tx.incident.update({ where: { id: open.id }, data: { resolvedAt: now } });
        alert = { incidentId: open.id, kind: "up" };
      }
      status = "up";
    } else {
      const recent = await tx.check.findMany({
        where: { monitorId },
        orderBy: { checkedAt: "desc" },
        take: FAILURES_TO_OPEN_INCIDENT,
        select: { ok: true, checkedAt: true },
      });
      const confirmedDown = recent.length === FAILURES_TO_OPEN_INCIDENT && recent.every((c) => !c.ok);
      if (confirmedDown && !open) {
        // The outage started at the first failed check, not this one.
        const startedAt = recent[recent.length - 1]?.checkedAt ?? now;
        const incident = await tx.incident.create({ data: { monitorId, startedAt, cause: outcome.error ?? "Check failed" } });
        alert = { incidentId: incident.id, kind: "down" };
      }
      // One failure = degraded (could be a blip); two in a row (or an open incident) = down.
      status = confirmedDown || open ? "down" : "degraded";
    }

    const updated = await tx.monitor.update({
      where: { id: monitorId },
      data: { lastCheckedAt: now, ...(monitor.status === "paused" ? {} : { status }) },
      select: { status: true },
    });
    return { ...outcome, status: updated.status };
  });

  // Alerts go out after the transaction commits, so a slow webhook never holds DB locks.
  const pending = alert as { incidentId: string; kind: "down" | "up" } | null;
  if (pending) void notifyIncident(pending.incidentId, pending.kind);
  return result;
}
