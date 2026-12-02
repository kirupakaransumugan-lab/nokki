import "server-only";
import { getDb } from "@pingboard/db";

/**
 * GET /api/health (public). For load balancers / uptime monitors watching PingBoard itself
 * (PRD goal: 99.5% uptime of PingBoard). Reveals nothing but "ok" or "degraded".
 */
export async function GET() {
  try {
    await getDb().$queryRaw`SELECT 1`;
    return Response.json({ status: "ok" }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ status: "degraded" }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
