import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";

/**
 * Local dev: reuse the web app's settings (TOKEN_ENCRYPTION_KEY, SMTP, S3…) so both run the same jobs the same way.
 * Optional apps/worker/.env overrides them (e.g. REDIS_URL). In production, set real environment variables instead;
 * variables that are already set always win (process.loadEnvFile never overwrites them).
 */
export function loadLocalEnv(): void {
  for (const rel of ["../../.env", "../../../web/.env.local"]) {
    const file = fileURLToPath(new URL(rel, import.meta.url));
    if (existsSync(file)) process.loadEnvFile(file);
  }
}
