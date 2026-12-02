import "server-only";
import { z } from "zod";
import { getDb } from "@pingboard/db";
import { decryptSecret, encryptSecret, isEncryptionConfigured, maskSecret } from "@/backend/lib/crypto/secrets";
import { ServiceError } from "@/backend/lib/errors/service-error";
import { s3Configured } from "@/backend/lib/storage/s3";
import { parseOrThrow } from "@/backend/lib/errors/zod";
import { channelAvailability, sendToChannel } from "@/backend/services/alerts/senders";
import { verifyGitHubToken } from "@/backend/services/integrations/github";
import { fetchProviderData, ProviderAuthError } from "@/backend/services/integrations/providers";
import { syncIntegration } from "@/backend/services/integrations/sync";
import { webhookInfo } from "@/backend/webhooks/handler";

// ---------------------------------------------------------------- profile

const TIMEZONES = new Set(Intl.supportedValuesOf("timeZone").concat("UTC"));

const profileSchema = z.object({
  name: z.string().trim().min(1, "Enter your name").max(120),
  timezone: z.string().refine((tz) => TIMEZONES.has(tz), "Pick a timezone from the list"),
});

export async function getSettings(userId: string) {
  const db = getDb();
  const [user, channels, integrations] = await Promise.all([
    db.user.findUniqueOrThrow({ where: { id: userId }, select: { name: true, email: true, timezone: true, plan: true, role: true, createdAt: true } }),
    db.alertChannel.findMany({ where: { userId }, orderBy: { createdAt: "asc" } }),
    db.integration.findMany({
      where: { userId },
      orderBy: { createdAt: "asc" },
      include: { _count: { select: { projects: true } } },
    }),
  ]);

  return {
    profile: { ...user, createdAt: user.createdAt.toISOString() },
    timezones: [...TIMEZONES].sort(),
    encryptionReady: isEncryptionConfigured(),
    s3Ready: s3Configured(),
    availability: channelAvailability(),
    channels: channels.map((c) => {
      let target = "Encrypted";
      try {
        target = c.type === "discord" ? maskSecret(decryptSecret(c.targetEnc)) : decryptSecret(c.targetEnc);
      } catch {
        // key missing or changed: keep "Encrypted"
      }
      return { id: c.id, type: c.type, target, isEnabled: c.isEnabled, verifiedAt: c.verifiedAt?.toISOString() ?? null };
    }),
    integrations: integrations.map((i) => ({
      id: i.id,
      provider: i.provider,
      teamId: i.teamId,
      status: i.status,
      lastSyncedAt: i.lastSyncedAt?.toISOString() ?? null,
      projectCount: i._count.projects,
      webhook: webhookInfo(i.id, i.provider),
    })),
  };
}

export async function updateProfile(userId: string, input: unknown) {
  const data = parseOrThrow(profileSchema, input);
  await getDb().user.update({ where: { id: userId }, data });
}

// ---------------------------------------------------------------- alert channels

const channelSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("email"), target: z.string().trim().email("Enter a valid email address").max(191) }),
  z.object({
    type: z.literal("telegram"),
    target: z.string().trim().regex(/^(-?\d{5,20}|@[A-Za-z0-9_]{5,32})$/, "Enter a chat id (numbers) or @channelname"),
  }),
  z.object({
    type: z.literal("discord"),
    target: z
      .string()
      .trim()
      .regex(/^https:\/\/(discord\.com|discordapp\.com)\/api\/webhooks\/\d+\/[\w-]+$/, "Paste a Discord webhook URL"),
  }),
]);

async function getOwnedChannel(userId: string, id: string) {
  const channel = await getDb().alertChannel.findFirst({ where: { id, userId } });
  if (!channel) throw new ServiceError(404, "Alert channel not found.");
  return channel;
}

export async function createChannel(userId: string, input: unknown) {
  const data = parseOrThrow(channelSchema, input);
  if ((await getDb().alertChannel.count({ where: { userId } })) >= 10) throw new ServiceError(422, "You can have up to 10 alert channels.");
  return getDb().alertChannel.create({
    data: { userId, type: data.type, targetEnc: encryptSecret(data.target) },
    select: { id: true },
  });
}

export async function setChannelEnabled(userId: string, id: string, input: unknown) {
  const { isEnabled } = parseOrThrow(z.object({ isEnabled: z.boolean() }), input);
  await getOwnedChannel(userId, id);
  await getDb().alertChannel.update({ where: { id }, data: { isEnabled } });
}

export async function deleteChannel(userId: string, id: string) {
  await getOwnedChannel(userId, id);
  await getDb().alertChannel.delete({ where: { id } });
}

/** "Send test" button (PRD F-10). Marks the channel verified when delivery succeeds. */
export async function testChannel(userId: string, id: string) {
  const channel = await getOwnedChannel(userId, id);
  const result = await sendToChannel(channel.type, decryptSecret(channel.targetEnc), {
    title: "✅ PingBoard test alert",
    body: "If you can read this, alerts to this channel work.",
    ok: true,
  });
  if (!result.success) throw new ServiceError(422, result.error ?? "The test message couldn't be sent.");
  await getDb().alertChannel.update({ where: { id }, data: { verifiedAt: new Date() } });
}

// ---------------------------------------------------------------- integrations

const integrationSchema = z.object({
  provider: z.enum(["github", "vercel", "netlify", "railway", "aws_amplify"]),
  token: z.string().trim().min(10, "Paste the full API token").max(500),
  teamId: z
    .string()
    .trim()
    .max(100)
    .optional()
    .transform((v) => (v ? v : null)),
});

export async function connectIntegration(userId: string, input: unknown) {
  const parsed = parseOrThrow(integrationSchema, input);
  // teamId means "team" for Vercel and "region" for AWS Amplify; other providers don't use it.
  const usesTeamId = parsed.provider === "vercel" || parsed.provider === "aws_amplify";
  const data = { ...parsed, teamId: usesTeamId ? parsed.teamId : null };
  if (data.provider === "aws_amplify" && !/^[a-z]{2}(-gov)?-[a-z]+-\d$/.test(data.teamId ?? "")) {
    throw new ServiceError(400, "Choose a valid AWS region, e.g. us-east-1.", { teamId: "Choose a valid AWS region, e.g. us-east-1." });
  }
  if (!isEncryptionConfigured()) encryptSecret("check"); // throws the friendly "key missing" error

  const db = getDb();
  const existing = await db.integration.findFirst({ where: { userId, provider: data.provider, teamId: data.teamId } });
  if (existing) throw new ServiceError(409, "This provider is already connected. Disconnect it first to change the token.");

  // Verify the token before storing it.
  try {
    if (data.provider === "github") await verifyGitHubToken(data.token);
    else await fetchProviderData(data.provider, data.token, data.teamId);
  } catch (err) {
    const message = err instanceof ProviderAuthError ? err.message : "Couldn't reach the provider with this token.";
    throw new ServiceError(400, message, { token: message });
  }

  const integration = await db.integration.create({
    data: { userId, provider: data.provider, teamId: data.teamId, tokenEnc: encryptSecret(data.token) },
    select: { id: true },
  });
  await syncIntegration(integration.id).catch(() => {}); // status records any failure
  return integration;
}

async function getOwnedIntegration(userId: string, id: string) {
  const integration = await getDb().integration.findFirst({ where: { id, userId }, select: { id: true } });
  if (!integration) throw new ServiceError(404, "Integration not found.");
}

export async function disconnectIntegration(userId: string, id: string) {
  await getOwnedIntegration(userId, id);
  await getDb().integration.delete({ where: { id } }); // its projects + deployments cascade
}

export async function syncIntegrationNow(userId: string, id: string) {
  await getOwnedIntegration(userId, id);
  try {
    return await syncIntegration(id);
  } catch (err) {
    throw new ServiceError(422, err instanceof Error ? err.message : "Sync failed.");
  }
}

// ---------------------------------------------------------------- data export + account deletion

/** PRD privacy requirement: export all of a user's data. Secrets (tokens, alert targets, password hash) are excluded. */
export async function exportUserData(userId: string) {
  const db = getDb();
  const [user, projects, monitors, incidents, tasks, statusPages, channels, integrations] = await Promise.all([
    db.user.findUniqueOrThrow({ where: { id: userId }, select: { name: true, email: true, timezone: true, plan: true, createdAt: true } }),
    db.project.findMany({ where: { userId } }),
    db.monitor.findMany({ where: { userId } }),
    db.incident.findMany({ where: { monitor: { userId } } }),
    db.task.findMany({ where: { userId } }),
    db.statusPage.findMany({ where: { userId }, include: { monitors: true } }),
    db.alertChannel.findMany({ where: { userId }, select: { id: true, type: true, isEnabled: true, createdAt: true } }),
    db.integration.findMany({ where: { userId }, select: { id: true, provider: true, status: true, createdAt: true } }),
  ]);
  return { exportedAt: new Date().toISOString(), user, projects, monitors, incidents, tasks, statusPages, alertChannels: channels, integrations };
}

export async function deleteAccount(userId: string, input: unknown) {
  const { confirmEmail } = parseOrThrow(z.object({ confirmEmail: z.string().trim().toLowerCase() }), input);
  const user = await getDb().user.findUniqueOrThrow({ where: { id: userId }, select: { email: true } });
  if (confirmEmail !== user.email) {
    throw new ServiceError(400, "Type your email exactly to confirm.", { confirmEmail: "That doesn't match your email." });
  }
  await getDb().user.delete({ where: { id: userId } }); // every table cascades from users
}
