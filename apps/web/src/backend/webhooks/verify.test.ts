import { createHash, createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import { deriveWebhookSecret, safeEqual, verifyGitHubSignature, verifyNetlifySignature, verifyUrlToken } from "./verify";

const key = Buffer.alloc(32, 7);
const secret = deriveWebhookSecret(key, "integration_1");
const body = JSON.stringify({ ref: "refs/heads/main", commits: [{ id: "abc" }] });

const b64url = (v: unknown) => Buffer.from(JSON.stringify(v)).toString("base64url");
function netlifyJwt(sec: string, raw: string, claims: Record<string, unknown> = {}, header: Record<string, unknown> = { alg: "HS256", typ: "JWT" }) {
  const payload = { iss: "netlify", sha256: createHash("sha256").update(raw).digest("hex"), ...claims };
  const unsigned = `${b64url(header)}.${b64url(payload)}`;
  return `${unsigned}.${createHmac("sha256", sec).update(unsigned).digest("base64url")}`;
}

describe("deriveWebhookSecret", () => {
  it("is stable for the same key and integration", () => {
    expect(deriveWebhookSecret(key, "integration_1")).toBe(secret);
    expect(secret).toHaveLength(32);
  });

  it("differs per integration and per key", () => {
    expect(deriveWebhookSecret(key, "integration_2")).not.toBe(secret);
    expect(deriveWebhookSecret(Buffer.alloc(32, 8), "integration_1")).not.toBe(secret);
  });
});

describe("safeEqual", () => {
  it("compares without throwing on different lengths", () => {
    expect(safeEqual("abc", "abc")).toBe(true);
    expect(safeEqual("abc", "abd")).toBe(false);
    expect(safeEqual("abc", "abcd")).toBe(false);
  });
});

describe("verifyGitHubSignature", () => {
  const sign = (sec: string, raw: string) => `sha256=${createHmac("sha256", sec).update(raw).digest("hex")}`;

  it("accepts a correct signature", () => {
    expect(verifyGitHubSignature(secret, body, sign(secret, body))).toBe(true);
  });

  it("rejects a wrong secret, a changed body, a missing header or the old sha1 header", () => {
    expect(verifyGitHubSignature(secret, body, sign("other-secret", body))).toBe(false);
    expect(verifyGitHubSignature(secret, `${body} `, sign(secret, body))).toBe(false);
    expect(verifyGitHubSignature(secret, body, null)).toBe(false);
    expect(verifyGitHubSignature(secret, body, `sha1=${createHmac("sha1", secret).update(body).digest("hex")}`)).toBe(false);
  });
});

describe("verifyNetlifySignature", () => {
  it("accepts a JWS signed with the secret whose sha256 matches the body", () => {
    expect(verifyNetlifySignature(secret, body, netlifyJwt(secret, body))).toBe(true);
  });

  it("rejects a token signed with another secret", () => {
    expect(verifyNetlifySignature(secret, body, netlifyJwt("other-secret", body))).toBe(false);
  });

  it("rejects when the body was changed after signing", () => {
    expect(verifyNetlifySignature(secret, '{"tampered":true}', netlifyJwt(secret, body))).toBe(false);
  });

  it("rejects a wrong issuer, a non-HS256 header and malformed tokens", () => {
    expect(verifyNetlifySignature(secret, body, netlifyJwt(secret, body, { iss: "someone-else" }))).toBe(false);
    expect(verifyNetlifySignature(secret, body, netlifyJwt(secret, body, {}, { alg: "none" }))).toBe(false);
    expect(verifyNetlifySignature(secret, body, "not-a-jwt")).toBe(false);
    expect(verifyNetlifySignature(secret, body, null)).toBe(false);
  });
});

describe("verifyUrlToken", () => {
  it("accepts only the exact secret", () => {
    expect(verifyUrlToken(secret, secret)).toBe(true);
    expect(verifyUrlToken(secret, secret.slice(1))).toBe(false);
    expect(verifyUrlToken(secret, null)).toBe(false);
    expect(verifyUrlToken(secret, "")).toBe(false);
  });
});
