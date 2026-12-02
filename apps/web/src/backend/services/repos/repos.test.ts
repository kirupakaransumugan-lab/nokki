import { describe, expect, it } from "vitest";
import { parseRepoQuery } from "./repos";
import { weeklyBuckets } from "./weeks";

describe("weeklyBuckets", () => {
  // Wednesday 2 Dec 2026 → current week starts Sunday 29 Nov
  const now = new Date("2026-12-02T15:00:00Z");

  it("returns `weeks` Sunday-starting buckets ending with the current week", () => {
    const weeks = weeklyBuckets(new Map(), 3, now);
    expect(weeks.map((w) => w.start)).toEqual(["2026-11-15", "2026-11-22", "2026-11-29"]);
    expect(weeks.map((w) => w.label)).toEqual(["Nov 15", "Nov 22", "Nov 29"]);
  });

  it("sums each day into its week and ignores days outside the window", () => {
    const perDay = new Map([
      ["2026-11-14", 9], // Saturday before the window
      ["2026-11-15", 1], // Sunday, first week
      ["2026-11-21", 2], // Saturday, first week
      ["2026-11-22", 3], // second week
      ["2026-12-02", 4], // today
    ]);
    expect(weeklyBuckets(perDay, 3, now).map((w) => w.count)).toEqual([3, 3, 4]);
  });
});

describe("parseRepoQuery", () => {
  it("defaults unknown or missing values", () => {
    expect(parseRepoQuery({})).toEqual({ q: "", sort: "pushed", filter: "all" });
    expect(parseRepoQuery({ sort: "DROP TABLE", filter: ["pinned"] })).toEqual({ q: "", sort: "pushed", filter: "all" });
  });

  it("keeps valid values and trims / caps the search", () => {
    expect(parseRepoQuery({ q: `  ${"x".repeat(150)}  `, sort: "stars", filter: "private" })).toEqual({
      q: "x".repeat(100),
      sort: "stars",
      filter: "private",
    });
  });
});
