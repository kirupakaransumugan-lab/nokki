import "server-only";
import { clientIp, rateLimit } from "@/backend/lib/rate-limit";
import { registerUser } from "@/backend/services/auth/register";

/** POST /api/auth/register */
export async function POST(request: Request) {
  const limit = rateLimit(`register:${clientIp(request.headers)}`, 5, 10 * 60_000);
  if (!limit.ok) {
    return Response.json(
      { error: `Too many sign-up attempts. Try again in ${Math.ceil(limit.retryAfterSec / 60)} min.` },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid request body." }, { status: 400 });
  }

  try {
    const result = await registerUser(body);
    if (!result.ok) {
      return Response.json({ error: result.error, fieldErrors: result.fieldErrors }, { status: result.status });
    }
    return Response.json({ user: result.user }, { status: 201 });
  } catch (error) {
    // Log only the message: never the request body, which contains the password.
    const message = error instanceof Error ? error.message : String(error);
    console.error("[register] failed:", message);
    // In development, show the real reason (e.g. missing DB settings) so setup problems are obvious.
    const shown = process.env.NODE_ENV === "development" ? `Server error: ${message}` : "Something went wrong. Please try again.";
    return Response.json({ error: shown }, { status: 500 });
  }
}
