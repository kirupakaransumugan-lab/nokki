import { beforeEach, describe, expect, it } from "vitest";
import { clientIp, rateLimit, resetRateLimits } from "./rate-limit";

describe("rateLimit", () => {
  beforeEach(() => resetRateLimits());

  it("allows up to the limit, then blocks", () => {
    const now = 1_000_000;
    for (let i = 0; i < 3; i++) expect(rateLimit("k", 3, 60_000, now + i).ok).toBe(true);
    const blocked = rateLimit("k", 3, 60_000, now + 10);
    expect(blocked.ok).toBe(false);
    expect(blocked.retryAfterSec).toBeGreaterThan(0);
  });

  it("frees up once the window has passed", () => {
    const now = 1_000_000;
    for (let i = 0; i < 3; i++) rateLimit("k", 3, 60_000, now);
    expect(rateLimit("k", 3, 60_000, now + 60_001).ok).toBe(true);
  });

  it("keeps keys independent", () => {
    rateLimit("a", 1, 60_000);
    expect(rateLimit("a", 1, 60_000).ok).toBe(false);
    expect(rateLimit("b", 1, 60_000).ok).toBe(true);
  });
});

describe("clientIp", () => {
  it("uses the first x-forwarded-for address", () => {
    expect(clientIp(new Headers({ "x-forwarded-for": "203.0.113.5, 10.0.0.1" }))).toBe("203.0.113.5");
  });
  it("falls back to local", () => {
    expect(clientIp(new Headers())).toBe("local");
    expect(clientIp(undefined)).toBe("local");
  });
});
