import { describe, expect, it } from "vitest";
import { countByDay, mergeDailyStats } from "./github-stats";

const since = new Date("2026-11-01T00:00:00Z");

describe("countByDay", () => {
  it("counts items per UTC day and skips items before `since` or without a date", () => {
    const items = [
      { at: "2026-11-02T08:00:00Z" },
      { at: "2026-11-02T23:59:59Z" },
      { at: "2026-11-05T00:00:00Z" },
      { at: "2026-10-31T23:59:59Z" }, // before since
      { at: null },
    ];
    const result = countByDay(items, (i) => i.at, since);
    expect([...result]).toEqual([
      ["2026-11-02", 2],
      ["2026-11-05", 1],
    ]);
  });

  it("includes items on the `since` day itself", () => {
    expect(countByDay([{ at: "2026-11-01T00:00:01Z" }], (i) => i.at, since).get("2026-11-01")).toBe(1);
  });
});

describe("mergeDailyStats", () => {
  it("joins both maps by day, sorted, with zeros where one side is missing", () => {
    const prs = new Map([["2026-11-03", 2], ["2026-11-01", 1]]);
    const reviews = new Map([["2026-11-03", 4], ["2026-11-02", 1]]);
    expect(mergeDailyStats(prs, reviews)).toEqual([
      { day: "2026-11-01", pullRequests: 1, codeReviews: 0 },
      { day: "2026-11-02", pullRequests: 0, codeReviews: 1 },
      { day: "2026-11-03", pullRequests: 2, codeReviews: 4 },
    ]);
  });

  it("returns no rows for no activity", () => {
    expect(mergeDailyStats(new Map(), new Map())).toEqual([]);
  });
});
