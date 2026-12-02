import "server-only";
import { findUserRole } from "@/backend/repositories/users";
import { ServiceError } from "@/backend/lib/errors/service-error";
import { s3Configured } from "@/backend/lib/storage/s3";
import { runDatabaseBackup } from "@/backend/services/backups/backup";
import { readPublicFile, uploadStatusPageLogo } from "@/backend/services/status-pages/logo";
import { authed } from "./wrap";

/** POST /api/status-pages/:id/logo  (multipart form, field "file") */
export const statusPageLogoUpload = authed("status-pages:logo", async ({ userId, params, request }) => {
  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  return uploadStatusPageLogo(userId, params.id ?? "", file instanceof File ? file : null);
});

/** POST /api/admin/backup  (admins only: run the nightly backup now) */
export const adminBackup = authed("admin:backup", async ({ userId }) => {
  if ((await findUserRole(userId)) !== "admin") throw new ServiceError(403, "Admins only.");
  if (!s3Configured()) throw new ServiceError(422, "S3 isn't configured, so backups can't be stored.");
  return runDatabaseBackup();
});

/** GET /files/:key...  (public; only status page logos are served) */
export async function getFile(_request: Request, { params }: { params: Promise<{ key: string[] }> }) {
  const key = (await params).key.join("/");
  const file = await readPublicFile(key).catch(() => null);
  if (!file) return new Response("Not found", { status: 404 });
  return new Response(Buffer.from(file.body), {
    headers: {
      "Content-Type": file.contentType,
      "Cache-Control": "public, max-age=86400, immutable", // keys are random, so files never change
      "X-Content-Type-Options": "nosniff",
    },
  });
}
