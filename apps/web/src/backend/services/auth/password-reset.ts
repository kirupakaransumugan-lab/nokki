import "server-only";
import { createHash, randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { getDb } from "@pingboard/db";
import { ServiceError } from "@/backend/lib/errors/service-error";
import { parseOrThrow } from "@/backend/lib/errors/zod";
import { rateLimit } from "@/backend/lib/rate-limit";
import { sendToChannel } from "@/backend/services/alerts/senders";
import { passwordRule } from "@/backend/validators/auth";

const TOKEN_TTL_MS = 30 * 60_000;
const GENERIC = "If an account exists for that email, we've sent a link to reset the password.";

const sha256 = (value: string) => createHash("sha256").update(value).digest("hex");

/**
 * Step 1: "Forgot password". Always answers the same way, so it can't be used to find out
 * which emails have accounts. Only a SHA-256 hash of the token is stored.
 */
export async function requestPasswordReset(input: unknown, origin: string, ip: string) {
  const { email } = parseOrThrow(z.object({ email: z.string().trim().toLowerCase().email("Enter a valid email address") }), input);

  if (!rateLimit(`reset:ip:${ip}`, 5, 15 * 60_000).ok || !rateLimit(`reset:email:${email}`, 3, 15 * 60_000).ok) {
    throw new ServiceError(429, "Too many reset requests. Try again in 15 minutes.");
  }

  const db = getDb();
  const user = await db.user.findUnique({ where: { email }, select: { id: true } });
  if (!user) return { message: GENERIC };

  const token = randomBytes(32).toString("base64url");
  await db.passwordResetToken.create({
    data: { userId: user.id, tokenHash: sha256(token), expiresAt: new Date(Date.now() + TOKEN_TTL_MS) },
  });

  const link = `${origin}/reset-password?token=${token}`;
  const sent = await sendToChannel("email", email, {
    title: "Reset your PingBoard password",
    body: `Someone asked to reset the password for this account. If it was you, open the link below within 30 minutes.\nIf it wasn't you, ignore this email.`,
    url: link,
    ok: true,
  });

  if (!sent.success && process.env.NODE_ENV === "development") {
    // Email isn't configured yet: during local development print the link so the flow can be tested.
    console.info(`[password-reset] email not sent (${sent.error}). Dev-only reset link: ${link}`);
  }
  return { message: GENERIC };
}

/** Step 2: set a new password with a valid, unused, unexpired token. */
export async function resetPassword(input: unknown) {
  const data = parseOrThrow(
    z
      .object({ token: z.string().min(20).max(200), password: passwordRule, confirmPassword: z.string() })
      .refine((d) => d.password === d.confirmPassword, { path: ["confirmPassword"], message: "Passwords don't match" }),
    input,
  );

  const db = getDb();
  const record = await db.passwordResetToken.findUnique({ where: { tokenHash: sha256(data.token) } });
  if (!record || record.usedAt || record.expiresAt < new Date()) {
    throw new ServiceError(400, "This reset link is invalid or has expired. Request a new one.");
  }

  const passwordHash = await bcrypt.hash(data.password, 12);
  await db.$transaction([
    db.user.update({ where: { id: record.userId }, data: { passwordHash } }),
    db.passwordResetToken.update({ where: { id: record.id }, data: { usedAt: new Date() } }),
    // Any other outstanding links for this user stop working.
    db.passwordResetToken.deleteMany({ where: { userId: record.userId, id: { not: record.id } } }),
  ]);
  return { message: "Your password has been changed. You can log in now." };
}
