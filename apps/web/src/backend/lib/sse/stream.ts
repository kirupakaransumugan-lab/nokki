/**
 * Server-Sent Events helpers. No Next.js or DB imports, so the change-detection loop is unit tested.
 */

/** One SSE frame. `data` is JSON-encoded; multi-line payloads are impossible because JSON has no raw newlines. */
export function sseFrame(event: string, data: unknown): string {
  return `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
}

export type ChangeStreamOptions = {
  /** Returns a value that changes whenever the client should refresh (e.g. a hash of statuses). */
  fingerprint: () => Promise<string>;
  signal: AbortSignal;
  pollMs?: number;
  heartbeatMs?: number;
  /** Close after this long; EventSource reconnects by itself, which re-checks auth and frees stuck connections. */
  maxLifetimeMs?: number;
  /** Injected in tests. */
  sleep?: (ms: number) => Promise<void>;
  now?: () => number;
};

const defaultSleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/**
 * A text/event-stream body that emits `ready` once, then `change` each time the fingerprint differs from the
 * last one sent, plus comment heartbeats so proxies don't drop the idle connection.
 */
export function changeStream({
  fingerprint,
  signal,
  pollMs = 5_000,
  heartbeatMs = 25_000,
  maxLifetimeMs = 5 * 60_000,
  sleep = defaultSleep,
  now = Date.now,
}: ChangeStreamOptions): ReadableStream<Uint8Array> {
  const encoder = new TextEncoder();

  return new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (text: string) => {
        if (!signal.aborted) controller.enqueue(encoder.encode(text));
      };
      const started = now();
      let lastHeartbeat = started;
      let last: string | null = null;

      try {
        send("retry: 5000\n\n"); // reconnect delay for EventSource
        last = await fingerprint();
        send(sseFrame("ready", { at: new Date(now()).toISOString() }));

        while (!signal.aborted && now() - started < maxLifetimeMs) {
          await sleep(pollMs);
          if (signal.aborted) break;
          const next = await fingerprint().catch(() => last); // a DB hiccup shouldn't end the stream
          if (next !== last) {
            last = next;
            send(sseFrame("change", { at: new Date(now()).toISOString() }));
          } else if (now() - lastHeartbeat >= heartbeatMs) {
            send(": keep-alive\n\n");
            lastHeartbeat = now();
          }
        }
      } catch {
        // fall through to close; the client reconnects
      }
      try {
        controller.close();
      } catch {
        // already closed by an aborted request
      }
    },
  });
}
