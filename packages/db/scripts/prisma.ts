// Runs the Prisma CLI with DATABASE_URL built from the separate DB_* values in packages/db/.env.
// Usage: node scripts/prisma.ts migrate dev --name init
import { spawnSync } from "node:child_process";
import { buildDatabaseUrl, loadDbEnv } from "../src/database-url.ts";

loadDbEnv();
const env = { ...process.env, DATABASE_URL: buildDatabaseUrl() };
const args = process.argv.slice(2).join(" ");

const result = spawnSync(`prisma ${args}`, { stdio: "inherit", shell: true, env });
process.exit(result.status ?? 1);
