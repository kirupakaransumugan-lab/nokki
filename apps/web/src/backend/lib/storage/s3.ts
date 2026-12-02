import "server-only";
import {
  DeleteObjectsCommand,
  GetObjectCommand,
  ListObjectsV2Command,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";

/**
 * AWS S3 storage for the app itself (PRD: status page logos + nightly backups).
 * Needs AWS_REGION and S3_BUCKET. Credentials come from the AWS SDK's default chain:
 *  - on EC2: the instance's IAM role (recommended: no keys stored on the server at all)
 *  - locally: AWS_ACCESS_KEY_ID + AWS_SECRET_ACCESS_KEY in apps/web/.env.local
 * Keep the bucket private: files are served through the app.
 */
export function s3Configured(): boolean {
  return Boolean(process.env.S3_BUCKET && process.env.AWS_REGION);
}

const g = globalThis as unknown as { s3?: S3Client };
function client(): S3Client {
  if (!s3Configured()) throw new Error("S3 isn't configured (AWS_REGION, S3_BUCKET and AWS keys in apps/web/.env.local).");
  g.s3 ??= new S3Client({ region: process.env.AWS_REGION });
  return g.s3;
}
const bucket = () => process.env.S3_BUCKET as string;

export async function putObject(key: string, body: Uint8Array | string, contentType: string) {
  await client().send(
    new PutObjectCommand({
      Bucket: bucket(),
      Key: key,
      Body: body,
      ContentType: contentType,
      ServerSideEncryption: "AES256", // encrypted at rest
    }),
  );
}

export async function getObject(key: string): Promise<{ body: Uint8Array; contentType: string } | null> {
  try {
    const res = await client().send(new GetObjectCommand({ Bucket: bucket(), Key: key }));
    if (!res.Body) return null;
    return { body: await res.Body.transformToByteArray(), contentType: res.ContentType ?? "application/octet-stream" };
  } catch (err) {
    if ((err as { name?: string }).name === "NoSuchKey") return null;
    throw err;
  }
}

/** Deletes objects under `prefix` older than `maxAgeDays` (used for backup retention). */
export async function deleteOlderThan(prefix: string, maxAgeDays: number): Promise<number> {
  const cutoff = Date.now() - maxAgeDays * 86_400_000;
  const listed = await client().send(new ListObjectsV2Command({ Bucket: bucket(), Prefix: prefix }));
  const old = (listed.Contents ?? []).filter((o) => o.Key && o.LastModified && o.LastModified.getTime() < cutoff);
  if (old.length === 0) return 0;
  await client().send(new DeleteObjectsCommand({ Bucket: bucket(), Delete: { Objects: old.map((o) => ({ Key: o.Key! })) } }));
  return old.length;
}

export async function deleteObject(key: string) {
  await client().send(new DeleteObjectsCommand({ Bucket: bucket(), Delete: { Objects: [{ Key: key }] } }));
}
