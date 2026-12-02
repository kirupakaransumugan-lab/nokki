import "server-only";
import { getDb, type Prisma } from "@pingboard/db";
import { ServiceError } from "@/backend/lib/errors/service-error";
import { projectSchema, projectUpdateSchema } from "@/backend/validators/project";
import type { ProjectCard, ProjectHealth, ProjectListResult, ProjectSort, ProjectTab, ProjectType } from "./types";

const MAX_PROJECTS_PER_USER = 50;
const DAY_MS = 86_400_000;
const ACTIVITY_DAYS = 30;

function fieldErrorsFrom(issues: { path: (string | number)[]; message: string }[]) {
  const errors: Record<string, string> = {};
  for (const issue of issues) errors[String(issue.path[0] ?? "form")] ??= issue.message;
  return errors;
}

/** A monitor can only be linked if it belongs to the same user. */
async function assertOwnMonitor(userId: string, monitorId: string | null | undefined) {
  if (!monitorId) return;
  const found = await getDb().monitor.findFirst({ where: { id: monitorId, userId }, select: { id: true } });
  if (!found) throw new ServiceError(400, "Pick one of your monitors.", { monitorId: "Pick one of your monitors." });
}

/** Links the project to an already-synced repository with the same GitHub URL, if there is one. */
async function findRepositoryId(userId: string, repoUrl: string | null | undefined) {
  if (!repoUrl) return null;
  const repo = await getDb().repository.findFirst({
    where: { userId, htmlUrl: repoUrl.replace(/\/$/, "") },
    select: { id: true },
  });
  return repo?.id ?? null;
}

async function getOwnedProject(userId: string, id: string) {
  const project = await getDb().project.findFirst({ where: { id, userId }, select: { id: true } });
  if (!project) throw new ServiceError(404, "Project not found.");
}

export async function listProjectsForUser(
  userId: string,
  options: { tab: ProjectTab; sort: ProjectSort; type: ProjectType | "all"; q: string },
): Promise<ProjectListResult> {
  const db = getDb();
  const where: Prisma.ProjectWhereInput = {
    userId,
    ...(options.tab !== "all" ? { status: options.tab } : {}),
    ...(options.type !== "all" ? { type: options.type } : {}),
    ...(options.q ? { OR: [{ name: { contains: options.q } }, { description: { contains: options.q } }] } : {}),
  };
  const orderBy: Prisma.ProjectOrderByWithRelationInput =
    options.sort === "name" ? { name: "asc" } : options.sort === "created" ? { createdAt: "desc" } : { updatedAt: "desc" };

  const [rows, statusCounts, monitors] = await Promise.all([
    db.project.findMany({
      where,
      orderBy,
      include: {
        monitor: { select: { status: true } },
        repository: { select: { id: true, openIssues: true, pushedAt: true } },
      },
    }),
    db.project.groupBy({ by: ["status"], where: { userId }, _count: { _all: true } }),
    db.monitor.findMany({ where: { userId }, select: { id: true, name: true }, orderBy: { name: "asc" } }),
  ]);

  // Daily commit counts for every linked repo, in one query.
  const repoIds = rows.flatMap((r) => (r.repository ? [r.repository.id] : []));
  const since = new Date(Date.now() - ACTIVITY_DAYS * DAY_MS);
  const stats = repoIds.length
    ? await db.commitDailyStat.findMany({ where: { repositoryId: { in: repoIds }, day: { gte: since } } })
    : [];

  const dayKeys = Array.from({ length: ACTIVITY_DAYS }, (_, i) =>
    new Date(Date.now() - (ACTIVITY_DAYS - 1 - i) * DAY_MS).toISOString().slice(0, 10),
  );

  const projects: ProjectCard[] = rows.map((p) => {
    const repoStats = p.repository ? stats.filter((s) => s.repositoryId === p.repository?.id) : [];
    const byDay = new Map(repoStats.map((s) => [s.day.toISOString().slice(0, 10), s.commits]));
    const activity = dayKeys.map((d) => byDay.get(d) ?? 0);
    const pushed = p.repository?.pushedAt;
    const updatedAt = pushed && pushed > p.updatedAt ? pushed : p.updatedAt;

    return {
      id: p.id,
      name: p.name,
      description: p.description,
      type: p.type,
      icon: p.icon,
      status: p.status,
      repoUrl: p.repoUrl,
      monitorId: p.monitorId,
      health: (p.monitor?.status ?? null) as ProjectHealth | null,
      commits30d: p.repository ? activity.reduce((a, b) => a + b, 0) : null,
      pullRequests: null, // needs the pull_requests table + GitHub sync
      issues: p.repository?.openIssues ?? null,
      activity,
      updatedAt: updatedAt.toISOString(),
    };
  });

  const count = (s: string) => statusCounts.find((c) => c.status === s)?._count._all ?? 0;
  return {
    projects,
    counts: { all: count("active") + count("archived"), active: count("active"), archived: count("archived") },
    monitors,
  };
}

export async function createProjectForUser(userId: string, input: unknown) {
  const parsed = projectSchema.safeParse(input);
  if (!parsed.success) throw new ServiceError(400, "Please fix the highlighted fields.", fieldErrorsFrom(parsed.error.issues));

  const db = getDb();
  if ((await db.project.count({ where: { userId } })) >= MAX_PROJECTS_PER_USER) {
    throw new ServiceError(422, `You can have up to ${MAX_PROJECTS_PER_USER} projects.`);
  }
  await assertOwnMonitor(userId, parsed.data.monitorId);

  const project = await db.project.create({
    data: { ...parsed.data, userId, repositoryId: await findRepositoryId(userId, parsed.data.repoUrl) },
    select: { id: true },
  });
  return project;
}

export async function updateProjectForUser(userId: string, id: string, input: unknown) {
  const parsed = projectUpdateSchema.safeParse(input);
  if (!parsed.success) throw new ServiceError(400, "Please fix the highlighted fields.", fieldErrorsFrom(parsed.error.issues));

  await getOwnedProject(userId, id);
  await assertOwnMonitor(userId, parsed.data.monitorId);

  const data: Prisma.ProjectUncheckedUpdateInput = { ...parsed.data };
  if (parsed.data.repoUrl !== undefined) data.repositoryId = await findRepositoryId(userId, parsed.data.repoUrl);
  await getDb().project.update({ where: { id }, data });
}

export async function deleteProjectForUser(userId: string, id: string) {
  await getOwnedProject(userId, id);
  await getDb().project.delete({ where: { id } });
}
