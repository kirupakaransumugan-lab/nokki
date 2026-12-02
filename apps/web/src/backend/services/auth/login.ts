import "server-only";
import bcrypt from "bcryptjs";
import { loginSchema } from "@/backend/validators/auth";
import { findUserForLogin, type PublicUser } from "@/backend/repositories/users";

// Comparing against a dummy hash when the email doesn't exist makes "unknown email" take as
// long as "wrong password", so response time can't reveal which emails have accounts.
// Created once on first use, with the same cost (12 rounds) as real password hashes.
let dummyHash: Promise<string> | undefined;
const getDummyHash = () => (dummyHash ??= bcrypt.hash("pingboard-timing-guard", 12));

/** Returns the user when email + password match, otherwise null. Never says which part was wrong. */
export async function verifyCredentials(input: unknown): Promise<PublicUser | null> {
  const parsed = loginSchema.safeParse(input);
  if (!parsed.success) return null;

  const { email, password } = parsed.data;
  const user = await findUserForLogin(email);

  // GitHub-only accounts have no password hash: treat them like an unknown email.
  const valid = await bcrypt.compare(password, user?.passwordHash ?? (await getDummyHash()));
  if (!user || !user.passwordHash || !valid) return null;

  return { id: user.id, name: user.name, email: user.email, role: user.role };
}
