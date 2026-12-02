import "server-only";
import { notFound, redirect } from "next/navigation";
import { findUserRole, type UserRole } from "@/backend/repositories/users";
import { auth } from "./config";

export type SessionUser = { id: string; name: string; email: string; role: UserRole };

/** For protected pages: returns the signed-in user or sends the visitor to /login. */
export async function requireUser(): Promise<SessionUser> {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");
  return {
    id: session.user.id,
    name: session.user.name ?? "",
    email: session.user.email ?? "",
    role: session.user.role,
  };
}

/**
 * For admin-only pages. Checks the role in the database, not the cookie, so promoting
 * (or demoting) someone with a manual SQL UPDATE takes effect on their next request.
 * Non-admins get a 404 so the page's existence isn't revealed.
 */
export async function requireAdmin(): Promise<SessionUser> {
  const user = await requireUser();
  const role = await findUserRole(user.id);
  if (role !== "admin") notFound();
  return { ...user, role };
}

/** For guest-only pages (login, register): signed-in users go straight to the dashboard. */
export async function redirectIfSignedIn(): Promise<void> {
  const session = await auth();
  if (session?.user?.id) redirect("/dashboard");
}
