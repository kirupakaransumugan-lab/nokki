// Builds the MySQL connection URL Prisma needs from separate settings in packages/db/.env.
// Only uses erasable TypeScript syntax so `node scripts/prisma.ts` can run it directly.
import fs from "node:fs";
import path from "node:path";
import { config } from "dotenv";

// Each setting accepts the DATABASE_* name (used in packages/db/.env) or the shorter DB_* alias.
const SETTINGS = {
  host: ["DATABASE_HOST", "DB_HOST"],
  port: ["DATABASE_PORT", "DB_PORT"],
  name: ["DATABASE_NAME", "DB_NAME"],
  user: ["DATABASE_USER", "DB_USER"],
  password: ["DATABASE_PASSWORD", "DB_PASSWORD"],
} as const;

type Setting = keyof typeof SETTINGS;

function read(env: NodeJS.ProcessEnv, setting: Setting): string | undefined {
  for (const key of SETTINGS[setting]) {
    if (env[key] !== undefined) return env[key];
  }
  return undefined;
}

/** Loads packages/db/.env once, found by walking up to the monorepo root (works from web, worker or scripts). */
export function loadDbEnv(): void {
  if (process.env.DATABASE_URL !== undefined || read(process.env, "host") !== undefined) return;

  let dir = process.cwd();
  while (true) {
    if (fs.existsSync(path.join(dir, "pnpm-workspace.yaml"))) {
      config({ path: path.join(dir, "packages", "db", ".env") });
      return;
    }
    const parent = path.dirname(dir);
    if (parent === dir) return;
    dir = parent;
  }
}

export function buildDatabaseUrl(env: NodeJS.ProcessEnv = process.env): string {
  // A full DATABASE_URL wins if present; otherwise build it from the separate settings.
  if (env.DATABASE_URL) return env.DATABASE_URL;

  const values = {
    host: read(env, "host"),
    port: read(env, "port"),
    name: read(env, "name"),
    user: read(env, "user"),
    password: read(env, "password"),
  };

  // An empty password is allowed (local MySQL root often has none); every other value must be set.
  const missing = (Object.keys(values) as Setting[])
    .filter((s) => (s === "password" ? values[s] === undefined : !values[s]))
    .map((s) => SETTINGS[s][0]);
  if (missing.length > 0) {
    throw new Error(`Missing database settings: ${missing.join(", ")}. Add them to packages/db/.env`);
  }

  // Encode credentials so characters like @ : / # ! in a password don't break the URL.
  const user = encodeURIComponent(values.user as string);
  const password = encodeURIComponent(values.password as string);
  const name = encodeURIComponent(values.name as string);

  // Optional TLS (AWS RDS / Aiven): DATABASE_SSL_CA = absolute path to the provider's CA bundle,
  // e.g. /etc/pingboard/rds-global-bundle.pem. The server certificate is then verified ("strict").
  const ca = env.DATABASE_SSL_CA;
  const ssl = ca ? `?sslcert=${encodeURIComponent(ca)}&sslaccept=strict` : "";
  return `mysql://${user}:${password}@${values.host}:${values.port}/${name}${ssl}`;
}
