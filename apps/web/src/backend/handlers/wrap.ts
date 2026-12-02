import "server-only";
import { errorResponse, readJson, requireApiUserId } from "@/backend/auth/api";

type Ctx = { params: Promise<Record<string, string>> };
type Handler = (args: { userId: string; request: Request; params: Record<string, string>; body: () => Promise<unknown> }) => Promise<unknown>;

/**
 * Wraps an authenticated API handler: requires login, runs `fn`, turns its return value into JSON
 * (or passes a Response through) and converts errors into proper status codes.
 */
export function authed(tag: string, fn: Handler, status = 200) {
  return async (request: Request, ctx: Ctx) => {
    try {
      const userId = await requireApiUserId();
      const params = (await ctx?.params) ?? {};
      const result = await fn({ userId, request, params, body: () => readJson(request) });
      if (result instanceof Response) return result;
      return Response.json(result ?? { ok: true }, { status });
    } catch (error) {
      return errorResponse(error, tag);
    }
  };
}
