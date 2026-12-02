import { randomBytes } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { decryptSecret, encryptSecret, isEncryptionConfigured, maskSecret } from "./secrets";

describe("AES-256-GCM secrets", () => {
  const original = process.env.TOKEN_ENCRYPTION_KEY;
  beforeEach(() => {
    process.env.TOKEN_ENCRYPTION_KEY = randomBytes(32).toString("base64"); // throwaway key for tests only
  });
  afterEach(() => {
    process.env.TOKEN_ENCRYPTION_KEY = original;
  });

  it("round-trips a value", () => {
    const stored = encryptSecret("ghp_example_token_value");
    expect(stored.startsWith("v1:")).toBe(true);
    expect(stored).not.toContain("ghp_example");
    expect(decryptSecret(stored)).toBe("ghp_example_token_value");
  });

  it("uses a fresh IV each time", () => {
    expect(encryptSecret("same")).not.toBe(encryptSecret("same"));
  });

  it("detects tampering", () => {
    const [v, iv, tag, data] = encryptSecret("secret").split(":");
    const flipped = Buffer.from(data!, "base64");
    flipped[0] = flipped[0]! ^ 0xff;
    expect(() => decryptSecret([v, iv, tag, flipped.toString("base64")].join(":"))).toThrow();
  });

  it("refuses to work without a valid key", () => {
    process.env.TOKEN_ENCRYPTION_KEY = "";
    expect(isEncryptionConfigured()).toBe(false);
    process.env.TOKEN_ENCRYPTION_KEY = Buffer.from("too short").toString("base64");
    expect(() => encryptSecret("x")).toThrow(/32 bytes/);
  });

  it("masks values for display", () => {
    expect(maskSecret("https://discord.com/api/webhooks/123/abcdef")).toBe("http…cdef");
    expect(maskSecret("short")).toBe("••••");
  });
});
