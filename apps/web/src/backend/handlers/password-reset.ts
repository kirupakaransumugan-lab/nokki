import "server-only";
import { errorResponse, readJson } from "@/backend/auth/api";
import { clientIp } from "@/backend/lib/rate-limit";
import { requestPasswordReset, resetPassword } from "@/backend/services/auth/password-reset";

/** POST /api/auth/forgot-password  { email } (public) */
export async function forgotPassword(request: Request) {
  try {
    const origin = process.env.AUTH_URL ?? new URL(request.url).origin;
    return Response.json(await requestPasswordReset(await readJson(request), origin, clientIp(request.headers)));
  } catch (error) {
    return errorResponse(error, "auth:forgot");
  }
}

/** POST /api/auth/reset-password  { token, password, confirmPassword } (public) */
export async function resetPasswordHandler(request: Request) {
  try {
    return Response.json(await resetPassword(await readJson(request)));
  } catch (error) {
    return errorResponse(error, "auth:reset");
  }
}
