import "server-only";
import { getDb, Prisma } from "@pingboard/db";

export type UserRole = "user" | "admin";
export type PublicUser = { id: string; name: string; email: string; role: UserRole };

const publicFields = { id: true, name: true, email: true, role: true } as const;

export function findUserByEmail(email: string) {
  return getDb().user.findUnique({ where: { email }, select: { id: true } });
}

/** Only for verifying a login: the only query that ever returns the password hash. */
export function findUserForLogin(email: string) {
  return getDb().user.findUnique({
    where: { email },
    select: { ...publicFields, passwordHash: true },
  });
}

/** Current role straight from the database (used for admin checks, so a manual promotion applies immediately). */
export async function findUserRole(id: string): Promise<UserRole | null> {
  const user = await getDb().user.findUnique({ where: { id }, select: { role: true } });
  return user?.role ?? null;
}

/**
 * For "Sign in with Google": returns the existing account with this (Google-verified) email,
 * or creates one without a password. Existing email/password users are linked by email.
 */
export async function findOrCreateOAuthUser(profile: {
  email: string;
  name: string | null;
  avatarUrl: string | null;
  githubLogin?: string | null;
}) {
  const db = getDb();
  const email = profile.email.trim().toLowerCase();
  const existing = await db.user.findUnique({
    where: { email },
    select: { id: true, role: true, avatarUrl: true, githubLogin: true },
  });
  if (existing) {
    if (!existing.avatarUrl && profile.avatarUrl) {
      await db.user.update({ where: { id: existing.id }, data: { avatarUrl: profile.avatarUrl.slice(0, 500) } });
    }
    if (!existing.githubLogin && profile.githubLogin) {
      // github_login is unique; ignore if another account already claimed it.
      await db.user.update({ where: { id: existing.id }, data: { githubLogin: profile.githubLogin.slice(0, 100) } }).catch(() => {});
    }
    return { id: existing.id, role: existing.role };
  }
  try {
    return await db.user.create({
      data: { email, name: (profile.name || email.split("@")[0] || "New user").slice(0, 120), avatarUrl: profile.avatarUrl?.slice(0, 500) ?? null },
      select: { id: true, role: true },
    });
  } catch (error) {
    // Two first-time Google logins at the same moment: the second one reuses the row.
    if (isUniqueViolation(error)) {
      return db.user.findUniqueOrThrow({ where: { email }, select: { id: true, role: true } });
    }
    throw error;
  }
}

export function createUser(data: { name: string; email: string; passwordHash: string }): Promise<PublicUser> {
  return getDb().user.create({ data, select: publicFields });
}

/** True when an insert failed because a UNIQUE column (e.g. email) already has that value. */
export function isUniqueViolation(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002";
}
