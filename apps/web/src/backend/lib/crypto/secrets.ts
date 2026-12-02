import "server-only";
import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
import { ServiceError } from "@/backend/lib/errors/service-error";

/**
 * AES-256-GCM encryption for third-party tokens and alert targets (PRD section 11).
 * Key: TOKEN_ENCRYPTION_KEY in apps/web/.env.local, 32 random bytes encoded as base64.
 * Stored format: v1:<iv>:<auth tag>:<ciphertext> (each base64).
 */
function getKey(): Buffer {
  const raw = process.env.TOKEN_ENCRYPTION_KEY;
  if (!raw) {
    throw new ServiceError(422, "TOKEN_ENCRYPTION_KEY isn't set in apps/web/.env.local, so secrets can't be stored yet.");
  }
  const key = Buffer.from(raw, "base64");
  if (key.length !== 32) {
    throw new ServiceError(422, "TOKEN_ENCRYPTION_KEY must be 32 bytes encoded as base64.");
  }
  return key;
}

export function encryptSecret(plain: string): string {
  const iv = randomBytes(12); // 96-bit IV, the recommended size for GCM
  const cipher = createCipheriv("aes-256-gcm", getKey(), iv);
  const encrypted = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  return ["v1", iv.toString("base64"), cipher.getAuthTag().toString("base64"), encrypted.toString("base64")].join(":");
}

export function decryptSecret(stored: string): string {
  const [version, iv, tag, data] = stored.split(":");
  if (version !== "v1" || !iv || !tag || !data) throw new Error("Unrecognised secret format");
  const decipher = createDecipheriv("aes-256-gcm", getKey(), Buffer.from(iv, "base64"));
  decipher.setAuthTag(Buffer.from(tag, "base64")); // tampered data fails here
  return Buffer.concat([decipher.update(Buffer.from(data, "base64")), decipher.final()]).toString("utf8");
}

/** For display: "abc…xyz". Never show full secrets in the UI. */
export function maskSecret(value: string): string {
  if (value.length <= 8) return "••••";
  return `${value.slice(0, 4)}…${value.slice(-4)}`;
}

export function isEncryptionConfigured(): boolean {
  try {
    getKey();
    return true;
  } catch {
    return false;
  }
}
