import "server-only";
import { errorResponse, readJson, requireApiUserId } from "@/backend/auth/api";
import {
  checkMonitorNow,
  createMonitorForUser,
  deleteMonitorForUser,
  listMonitorsForUser,
  setMonitorPaused,
} from "@/backend/services/uptime/monitors";

type IdContext = { params: Promise<{ id: string }> };

/** GET /api/monitors */
export async function listMonitors() {
  try {
    const userId = await requireApiUserId();
    return Response.json({ monitors: await listMonitorsForUser(userId) });
  } catch (error) {
    return errorResponse(error, "monitors:list");
  }
}

/** POST /api/monitors */
export async function createMonitor(request: Request) {
  try {
    const userId = await requireApiUserId();
    const monitor = await createMonitorForUser(userId, await readJson(request));
    return Response.json({ monitor }, { status: 201 });
  } catch (error) {
    return errorResponse(error, "monitors:create");
  }
}

/** PATCH /api/monitors/:id  body: { paused: boolean } */
export async function updateMonitor(request: Request, { params }: IdContext) {
  try {
    const userId = await requireApiUserId();
    await setMonitorPaused(userId, (await params).id, await readJson(request));
    return Response.json({ ok: true });
  } catch (error) {
    return errorResponse(error, "monitors:update");
  }
}

/** DELETE /api/monitors/:id */
export async function deleteMonitor(_request: Request, { params }: IdContext) {
  try {
    const userId = await requireApiUserId();
    await deleteMonitorForUser(userId, (await params).id);
    return Response.json({ ok: true });
  } catch (error) {
    return errorResponse(error, "monitors:delete");
  }
}

/** POST /api/monitors/:id/check  (run a check now) */
export async function checkNow(_request: Request, { params }: IdContext) {
  try {
    const userId = await requireApiUserId();
    return Response.json({ result: await checkMonitorNow(userId, (await params).id) });
  } catch (error) {
    return errorResponse(error, "monitors:check");
  }
}
