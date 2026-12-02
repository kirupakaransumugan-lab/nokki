import "server-only";
import { ServiceError } from "@/backend/lib/errors/service-error";
import { auth } from "./config";

/** For API routes: returns the signed-in user's id or throws a 401. */
export async function requireApiUserId(): Promise<string> {
  const session = await auth();
  if (!session?.user?.id) throw new ServiceError(401, "Please log in.");
  return session.user.id;
}

/** Converts thrown errors into JSON responses; unexpected errors are logged and hidden. */
export function errorResponse(error: unknown, tag: string): Response {
  if (error instanceof ServiceError) {
    return Response.json({ error: error.message, fieldErrors: error.fieldErrors }, { status: error.status });
  }
  const message = error instanceof Error ? error.message : String(error);
  console.error(`[${tag}] failed:`, message);
  const shown = process.env.NODE_ENV === "development" ? `Server error: ${message}` : "Something went wrong. Please try again.";
  return Response.json({ error: shown }, { status: 500 });
}

export async function readJson(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    throw new ServiceError(400, "Invalid request body.");
  }
}
