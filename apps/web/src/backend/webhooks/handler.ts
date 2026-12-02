import "server-only";
import { after } from "next/server";
import { getDb } from "@pingboard/db";
import { clientIp, rateLimit } from "@/backend/lib/rate-limit";
import { syncIntegration } from "@/backend/services/integrations/sync";
import { deriveWebhookSecret, verifyGitHubSignature, verifyNetlifySignature, verifyUrlToken } from "./verify";

export type WebhookProvider = "github" | "vercel" | "netlify" | "railway";

const MAX_BODY_BYTES = 1_000_000;
/** GitHub events that change something the dashboard shows. Others (stars, forks, wiki…) are acknowledged and ignored. */
const GITHUB_EVENTS = new Set(["push", "pull_request", "pull_request_review", "issues", "repository", "create", "delete"]);

/** Providers that sign the body; the rest use ?token= (see verifyUrlToken). */
export const SIGNED_PROVIDERS: ReadonlySet<WebhookProvider> = new Set(["github", "netlify"]);

/** The secret for one integration, or null when TOKEN_ENCRYPTION_KEY isn't configured. */
export function webhookSecretFor(integrationId: string): string | null {
  const raw = process.env.TOKEN_ENCRYPTION_KEY;
  if (!raw) return null;
  const key = Buffer.from(raw, "base64");
  return key.length === 32 ? deriveWebhookSecret(key, integrationId) : null;
}

/** What Settings shows so the user can paste it into the provider's webhook form. */
export function webhookInfo(integrationId: string, provider: string) {
  if (!["github", "vercel", "netlify", "railway"].includes(provider)) return null; // e.g. AWS Amplify: sync only
  const secret = webhookSecretFor(integrationId);
  if (!secret) return null;
  const signed = SIGNED_PROVIDERS.has(provider as WebhookProvider);
  const path = `/api/webhooks/${provider}/${integrationId}`;
  return signed ? { path, secret, signed } : { path: `${path}?token=${secret}`, secret: null, signed };
}

// ---- coalesced background sync: a burst of webhooks (e.g. 10 pushes) causes at most one extra run

const g = globalThis as unknown as { webhookSyncs?: Map<string, { dirty: boolean }> };
const running = (g.webhookSyncs ??= new Map());

async function requestSync(integrationId: string): Promise<void> {
  const current = running.get(integrationId);
  if (current) {
    current.dirty = true; // a run is in progress: do one more when it ends
    return;
  }
  const state = { dirty: false };
  running.set(integrationId, state);
  try {
    do {
      state.dirty = false;
      await syncIntegration(integrationId).catch((err) =>
        console.error("[webhook] sync failed:", err instanceof Error ? err.message : err),
      );
    } while (state.dirty);
  } finally {
    running.delete(integrationId);
  }
}

const reply = (status: number, message: string) => Response.json({ message }, { status });

/** POST /api/webhooks/{provider}/{integrationId} */
export async function handleWebhook(provider: WebhookProvider, request: Request, integrationId: string): Promise<Response> {
  const limit = rateLimit(`webhook:${integrationId}:${clientIp(request.headers)}`, 120, 60_000);
  if (!limit.ok) return new Response(null, { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } });

  const length = Number(request.headers.get("content-length") ?? 0);
  if (length > MAX_BODY_BYTES) return reply(413, "Payload too large");
  const rawBody = await request.text();
  if (rawBody.length > MAX_BODY_BYTES) return reply(413, "Payload too large");

  // Same answer for "unknown integration" and "bad signature", so ids can't be probed.
  const unauthorized = () => reply(401, "Invalid signature");
  const integration = await getDb().integration.findUnique({ where: { id: integrationId }, select: { provider: true, status: true } });
  const secret = webhookSecretFor(integrationId);
  if (!integration || integration.provider !== provider || !secret) return unauthorized();

  const valid =
    provider === "github"
      ? verifyGitHubSignature(secret, rawBody, request.headers.get("x-hub-signature-256"))
      : provider === "netlify"
        ? verifyNetlifySignature(secret, rawBody, request.headers.get("x-webhook-signature"))
        : verifyUrlToken(secret, new URL(request.url).searchParams.get("token"));
  if (!valid) return unauthorized();

  if (provider === "github") {
    const event = request.headers.get("x-github-event") ?? "";
    if (event === "ping") return reply(200, "pong");
    if (!GITHUB_EVENTS.has(event)) return reply(202, `Ignored event: ${event}`);
  }
  if (integration.status === "revoked") return reply(202, "Integration token was rejected; reconnect it in Settings.");

  // Answer within the provider's timeout (GitHub: 10 s); sync after the response is sent.
  after(() => requestSync(integrationId));
  return reply(202, "Sync queued");
}
