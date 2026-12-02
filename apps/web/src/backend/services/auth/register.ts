import "server-only";
import bcrypt from "bcryptjs";
import { registerSchema } from "@/backend/validators/auth";
import { createUser, findUserByEmail, isUniqueViolation, type PublicUser } from "@/backend/repositories/users";

const BCRYPT_ROUNDS = 12;
const EMAIL_TAKEN = "An account with this email already exists.";

export type RegisterResult =
  | { ok: true; user: PublicUser }
  | { ok: false; status: 400 | 409; error: string; fieldErrors?: Record<string, string> };

export async function registerUser(input: unknown): Promise<RegisterResult> {
  const parsed = registerSchema.safeParse(input);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const field = String(issue.path[0] ?? "form");
      fieldErrors[field] ??= issue.message;
    }
    return { ok: false, status: 400, error: "Please fix the highlighted fields.", fieldErrors };
  }

  const { name, email, password } = parsed.data;

  if (await findUserByEmail(email)) {
    return { ok: false, status: 409, error: EMAIL_TAKEN, fieldErrors: { email: EMAIL_TAKEN } };
  }

  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);

  try {
    const user = await createUser({ name, email, passwordHash });
    return { ok: true, user };
  } catch (error) {
    // Two sign-ups with the same email at the same moment: the UNIQUE index catches the second one.
    if (isUniqueViolation(error)) {
      return { ok: false, status: 409, error: EMAIL_TAKEN, fieldErrors: { email: EMAIL_TAKEN } };
    }
    throw error;
  }
}
