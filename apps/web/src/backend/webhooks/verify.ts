import { createHash, createHmac, timingSafeEqual } from "node:crypto";

/**
 * Signature checks for incoming webhooks. Pure functions (no env, no DB) so they're unit tested.
 *
 * Each integration has its own webhook secret, derived from TOKEN_ENCRYPTION_KEY + the integration id
 * (see webhookSecretFor). Nothing new is stored, and a leaked secret only affects one integration.
 */

/** Constant-time string compare; false for different lengths instead of throwing. */
export function safeEqual(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}

/** Derives the per-integration secret: HMAC-SHA256(key, "webhook:v1:<id>"), base64url, 32 chars. */
export function deriveWebhookSecret(key: Buffer, integrationId: string): string {
  return createHmac("sha256", key).update(`webhook:v1:${integrationId}`).digest("base64url").slice(0, 32);
}

/** GitHub: X-Hub-Signature-256 = "sha256=" + hex HMAC-SHA256(secret, raw body). */
export function verifyGitHubSignature(secret: string, rawBody: string, header: string | null): boolean {
  if (!header?.startsWith("sha256=")) return false;
  const expected = `sha256=${createHmac("sha256", secret).update(rawBody).digest("hex")}`;
  return safeEqual(expected, header);
}

/**
 * Netlify: X-Webhook-Signature is a JWT (HS256) signed with the secret ("JWS secret token" in Netlify),
 * whose payload has iss = "netlify" and sha256 = hex SHA-256 of the raw body.
 */
export function verifyNetlifySignature(secret: string, rawBody: string, header: string | null): boolean {
  const parts = header?.split(".");
  if (!parts || parts.length !== 3) return false;
  const [head, payload, signature] = parts as [string, string, string];

  const expected = createHmac("sha256", secret).update(`${head}.${payload}`).digest("base64url");
  if (!safeEqual(expected, signature)) return false;

  try {
    const alg = JSON.parse(Buffer.from(head, "base64url").toString("utf8")).alg;
    const claims = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    const bodyHash = createHash("sha256").update(rawBody).digest("hex");
    return alg === "HS256" && claims.iss === "netlify" && typeof claims.sha256 === "string" && safeEqual(claims.sha256, bodyHash);
  } catch {
    return false;
  }
}

/**
 * Providers whose webhook secret we can't choose (Vercel generates its own) or that don't sign at all (Railway)
 * prove themselves with the secret in the URL instead: ?token=<secret>. A webhook only triggers a re-sync
 * through the provider's API with the stored token, so a forged call can't inject data.
 */
export function verifyUrlToken(secret: string, token: string | null): boolean {
  return !!token && safeEqual(secret, token);
}
