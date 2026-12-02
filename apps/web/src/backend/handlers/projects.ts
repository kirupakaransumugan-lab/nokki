import "server-only";
import { errorResponse, readJson, requireApiUserId } from "@/backend/auth/api";
import {
  createProjectForUser,
  deleteProjectForUser,
  listProjectsForUser,
  updateProjectForUser,
} from "@/backend/services/projects/projects";
import { parseProjectQuery } from "@/backend/services/projects/query";

type IdContext = { params: Promise<{ id: string }> };

/** GET /api/projects?tab=&sort=&type=&q= */
export async function listProjects(request: Request) {
  try {
    const userId = await requireApiUserId();
    const query = parseProjectQuery(Object.fromEntries(new URL(request.url).searchParams));
    return Response.json(await listProjectsForUser(userId, query));
  } catch (error) {
    return errorResponse(error, "projects:list");
  }
}

/** POST /api/projects */
export async function createProject(request: Request) {
  try {
    const userId = await requireApiUserId();
    return Response.json({ project: await createProjectForUser(userId, await readJson(request)) }, { status: 201 });
  } catch (error) {
    return errorResponse(error, "projects:create");
  }
}

/** PATCH /api/projects/:id  (edit fields, or { status: "archived" | "active" }) */
export async function updateProject(request: Request, { params }: IdContext) {
  try {
    const userId = await requireApiUserId();
    await updateProjectForUser(userId, (await params).id, await readJson(request));
    return Response.json({ ok: true });
  } catch (error) {
    return errorResponse(error, "projects:update");
  }
}

/** DELETE /api/projects/:id */
export async function deleteProject(_request: Request, { params }: IdContext) {
  try {
    const userId = await requireApiUserId();
    await deleteProjectForUser(userId, (await params).id);
    return Response.json({ ok: true });
  } catch (error) {
    return errorResponse(error, "projects:delete");
  }
}
