import { errorResponse, requireApiUserId } from "@/backend/auth/api";
import { changeStream } from "@/backend/lib/sse/stream";
import { liveFingerprint } from "@/backend/services/events/fingerprint";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/** GET /api/events: Server-Sent Events. Emits `change` when monitors, incidents, deploys or syncs change. */
export async function GET(request: Request) {
  let userId: string;
  try {
    userId = await requireApiUserId();
  } catch (error) {
    return errorResponse(error, "events");
  }

  const body = changeStream({ fingerprint: () => liveFingerprint(userId), signal: request.signal });
  return new Response(body, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no", // nginx: don't buffer the stream
    },
  });
}
