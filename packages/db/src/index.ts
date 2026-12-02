import { PrismaClient } from "@prisma/client";
import { buildDatabaseUrl, loadDbEnv } from "./database-url";

// Reuse one client across hot reloads in dev, otherwise each reload opens new MySQL connections.
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

/** Lazily creates the Prisma client so a missing env only fails when the DB is actually used. */
export function getDb(): PrismaClient {
  if (!globalForPrisma.prisma) {
    loadDbEnv();
    globalForPrisma.prisma = new PrismaClient({ datasourceUrl: buildDatabaseUrl() });
  }
  return globalForPrisma.prisma;
}

export { Prisma } from "@prisma/client";
export type {
  User,
  Monitor,
  MonitorStatus,
  HttpMethod,
  DeployStatus,
  Provider,
  TaskPriority,
} from "@prisma/client";
