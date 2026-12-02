import { describe, expect, it } from "vitest";
import { redisConnection } from "../src/lib/connection";

describe("redisConnection", () => {
  it("defaults to the docker-compose Valkey", () => {
    expect(redisConnection("redis://127.0.0.1:6379")).toMatchObject({ host: "127.0.0.1", port: 6379, db: 0, tls: undefined });
  });

  it("parses credentials, db number and TLS", () => {
    expect(redisConnection("rediss://user:p%40ss@cache.example.com:6380/3")).toMatchObject({
      host: "cache.example.com",
      port: 6380,
      username: "user",
      password: "p@ss",
      db: 3,
      tls: {},
    });
  });

  it("always disables per-request retries (required by BullMQ workers)", () => {
    expect(redisConnection("redis://localhost")).toHaveProperty("maxRetriesPerRequest", null);
  });

  it("rejects non-redis URLs", () => {
    expect(() => redisConnection("http://localhost:6379")).toThrow(/redis:\/\//);
  });
});
