import { describe, expect, it } from "vitest";
import { PROCESSORS } from "../src/jobs";
import { QUEUES, SCHEDULES } from "../src/queues/schedules";

describe("SCHEDULES", () => {
  it("has unique scheduler ids (they are upsert keys in Valkey)", () => {
    const ids = SCHEDULES.map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("gives every queue at least one schedule and uses only known queues", () => {
    for (const q of QUEUES) expect(SCHEDULES.some((s) => s.queue === q)).toBe(true);
    for (const s of SCHEDULES) expect(QUEUES).toContain(s.queue);
  });

  it("has a processor for every scheduled job, and no unused processors", () => {
    expect(new Set(SCHEDULES.map((s) => s.job))).toEqual(new Set(Object.keys(PROCESSORS)));
  });

  it("matches the web scheduler's cadence: checks every 15 s, sync every 10 min", () => {
    expect(SCHEDULES.find((s) => s.job === "uptime.check-due")?.repeat).toEqual({ every: 15_000 });
    expect(SCHEDULES.find((s) => s.job === "integrations.sync")?.repeat).toEqual({ every: 600_000 });
  });

  it("runs nightly jobs in UTC after 00:30, rollup first", () => {
    const nightly = SCHEDULES.filter((s) => "pattern" in s.repeat).map((s) => {
      const r = s.repeat as { pattern: string; tz: string };
      const [minute, hour] = r.pattern.split(" ").map(Number);
      return { job: s.job, tz: r.tz, at: hour! * 60 + minute! };
    });
    expect(nightly.every((n) => n.tz === "UTC" && n.at >= 30)).toBe(true);
    const rollup = nightly.find((n) => n.job === "stats.rollup")!;
    expect(nightly.every((n) => n.job === "stats.rollup" || n.at > rollup.at)).toBe(true);
  });
});
