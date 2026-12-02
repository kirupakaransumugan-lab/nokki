import { describe, expect, it } from "vitest";
import { changeStream, sseFrame } from "./stream";

/** Drives changeStream with a fake clock: each sleep() advances time instantly. */
async function collect(fingerprints: (string | Error)[], opts: { maxLifetimeMs?: number; heartbeatMs?: number; abortAfterPolls?: number } = {}) {
  let t = 0;
  let polls = 0;
  const controller = new AbortController();
  const values = [...fingerprints];
  const stream = changeStream({
    signal: controller.signal,
    pollMs: 1_000,
    heartbeatMs: opts.heartbeatMs ?? 60_000,
    maxLifetimeMs: opts.maxLifetimeMs ?? 10_000,
    now: () => t,
    sleep: async (ms) => {
      t += ms;
      polls++;
      if (opts.abortAfterPolls !== undefined && polls >= opts.abortAfterPolls) controller.abort();
    },
    fingerprint: async () => {
      const next = values.length > 1 ? values.shift()! : values[0]!;
      if (next instanceof Error) throw next;
      return next;
    },
  });
  return await new Response(stream).text();
}

const count = (text: string, needle: string) => text.split(needle).length - 1;

describe("sseFrame", () => {
  it("formats an event with JSON data and a blank-line terminator", () => {
    expect(sseFrame("change", { a: 1 })).toBe('event: change\ndata: {"a":1}\n\n');
  });
});

describe("changeStream", () => {
  it("sends retry + ready first, and no change while the fingerprint is stable", async () => {
    const text = await collect(["same"]);
    expect(text.startsWith("retry: 5000\n\nevent: ready\n")).toBe(true);
    expect(count(text, "event: change")).toBe(0);
  });

  it("sends one change per fingerprint transition", async () => {
    // initial a, then: a, b, b, c, c… → transitions a→b and b→c
    const text = await collect(["a", "a", "b", "b", "c"]);
    expect(count(text, "event: change")).toBe(2);
  });

  it("keeps going when the fingerprint query fails once", async () => {
    const text = await collect(["a", new Error("db hiccup"), "b"]);
    expect(count(text, "event: change")).toBe(1);
  });

  it("sends keep-alive comments when idle", async () => {
    const text = await collect(["same"], { heartbeatMs: 3_000, maxLifetimeMs: 10_000 });
    expect(count(text, ": keep-alive")).toBeGreaterThanOrEqual(2);
  });

  it("ends after maxLifetime so EventSource reconnects", async () => {
    const text = await collect(["same"], { maxLifetimeMs: 3_000 });
    expect(text).toContain("event: ready");
  });

  it("stops when the request is aborted", async () => {
    const text = await collect(["a", "b", "c", "d", "e"], { abortAfterPolls: 1, maxLifetimeMs: 60_000 });
    expect(count(text, "event: change")).toBe(0);
  });
});
