import "server-only";
import { randomBytes } from "node:crypto";
import { getDb } from "@pingboard/db";
import { ServiceError } from "@/backend/lib/errors/service-error";
import { getObject, putObject, s3Configured } from "@/backend/lib/storage/s3";

const MAX_BYTES = 512 * 1024;
// SVG is deliberately excluded: it can carry scripts and would be served from our own domain.
const TYPES: Record<string, string> = { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp" };
const PREFIX = "status-logos/";

/** Checks the real file signature, not just the declared type. */
function sniff(bytes: Uint8Array): string | null {
  if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return "image/png";
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "image/jpeg";
  if (String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" && String.fromCharCode(...bytes.slice(8, 12)) === "WEBP") return "image/webp";
  return null;
}

/** Uploads a logo for one of the user's status pages to S3 and points logo_url at /files/... */
export async function uploadStatusPageLogo(userId: string, pageId: string, file: File | null) {
  if (!s3Configured()) throw new ServiceError(422, "Logo uploads need S3 (AWS settings in apps/web/.env.local). You can paste an https image URL instead.");
  const page = await getDb().statusPage.findFirst({ where: { id: pageId, userId }, select: { id: true } });
  if (!page) throw new ServiceError(404, "Status page not found.");
  if (!file || file.size === 0) throw new ServiceError(400, "Choose an image file.");
  if (file.size > MAX_BYTES) throw new ServiceError(400, "Logo must be 512 KB or smaller.");

  const bytes = new Uint8Array(await file.arrayBuffer());
  const type = sniff(bytes);
  if (!type || !TYPES[type]) throw new ServiceError(400, "Use a PNG, JPEG or WebP image.");

  const key = `${PREFIX}${pageId}/${randomBytes(8).toString("hex")}.${TYPES[type]}`;
  await putObject(key, bytes, type);
  const logoUrl = `/files/${key}`;
  await getDb().statusPage.update({ where: { id: pageId }, data: { logoUrl } });
  return { logoUrl };
}

/** Public file route: only serves status page logos (they appear on public pages anyway). */
export async function readPublicFile(key: string) {
  if (!key.startsWith(PREFIX) || key.includes("..") || !/^[a-z0-9/_.-]+$/i.test(key) || !s3Configured()) return null;
  return getObject(key);
}
