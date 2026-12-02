import "server-only";
import { z } from "zod";
import { getDb, type Prisma } from "@pingboard/db";
import { ServiceError } from "@/backend/lib/errors/service-error";
import { parseOrThrow } from "@/backend/lib/errors/zod";

const MAX_TASKS = 500;

const optional = (max: number) =>
  z.string().trim().max(max).optional().transform((v) => (v ? v : null));

const taskSchema = z.object({
  title: z.string().trim().min(1, "Write what needs doing").max(250, "Keep it under 250 characters"),
  notes: optional(2000),
  priority: z.enum(["low", "medium", "high"]).default("medium"),
  dueDate: optional(10).refine((v) => v === null || /^\d{4}-\d{2}-\d{2}$/.test(v), "Use a valid date"),
  incidentId: optional(25),
  githubIssueUrl: optional(500).refine((v) => v === null || /^https:\/\/github\.com\//.test(v), "Use a GitHub URL"),
});
const taskUpdateSchema = taskSchema.partial().extend({ isDone: z.boolean().optional() });

export type TaskFilter = "open" | "done" | "all";

export type TaskRow = {
  id: string;
  title: string;
  notes: string | null;
  priority: "low" | "medium" | "high";
  dueDate: string | null;
  isDone: boolean;
  completedAt: string | null;
  incident: { id: string; monitorName: string; resolved: boolean } | null;
  githubIssueUrl: string | null;
};

async function assertOwnIncident(userId: string, incidentId: string | null | undefined) {
  if (!incidentId) return;
  const found = await getDb().incident.findFirst({ where: { id: incidentId, monitor: { userId } }, select: { id: true } });
  if (!found) throw new ServiceError(400, "Pick one of your incidents.", { incidentId: "Pick one of your incidents." });
}

async function assertOwnTask(userId: string, id: string) {
  const found = await getDb().task.findFirst({ where: { id, userId }, select: { id: true } });
  if (!found) throw new ServiceError(404, "Task not found.");
}

const toDate = (v: string | null | undefined) => (v ? new Date(`${v}T00:00:00Z`) : v === null ? null : undefined);

export async function listTasks(userId: string, filter: TaskFilter) {
  const db = getDb();
  const where: Prisma.TaskWhereInput = { userId, ...(filter === "all" ? {} : { isDone: filter === "done" }) };
  const [rows, open, done, incidents] = await Promise.all([
    db.task.findMany({
      where,
      // Open first, then the user's own drag-and-drop order (PRD: drag to reorder).
      orderBy: [{ isDone: "asc" }, { sortOrder: "asc" }, { createdAt: "desc" }],
      include: { incident: { select: { id: true, resolvedAt: true, monitor: { select: { name: true } } } } },
    }),
    db.task.count({ where: { userId, isDone: false } }),
    db.task.count({ where: { userId, isDone: true } }),
    db.incident.findMany({
      where: { monitor: { userId } },
      orderBy: { startedAt: "desc" },
      take: 20,
      select: { id: true, startedAt: true, resolvedAt: true, monitor: { select: { name: true } } },
    }),
  ]);

  const tasks: TaskRow[] = rows.map((t) => ({
    id: t.id,
    title: t.title,
    notes: t.notes,
    priority: t.priority,
    dueDate: t.dueDate?.toISOString().slice(0, 10) ?? null,
    isDone: t.isDone,
    completedAt: t.completedAt?.toISOString() ?? null,
    incident: t.incident ? { id: t.incident.id, monitorName: t.incident.monitor.name, resolved: !!t.incident.resolvedAt } : null,
    githubIssueUrl: t.githubIssueUrl,
  }));

  return {
    tasks,
    counts: { open, done, all: open + done },
    incidents: incidents.map((i) => ({
      id: i.id,
      label: `${i.monitor.name}, ${i.startedAt.toISOString().slice(0, 10)}${i.resolvedAt ? "" : " (open)"}`,
    })),
  };
}

export async function createTask(userId: string, input: unknown) {
  const data = parseOrThrow(taskSchema, input);
  const db = getDb();
  if ((await db.task.count({ where: { userId } })) >= MAX_TASKS) throw new ServiceError(422, `You can have up to ${MAX_TASKS} tasks.`);
  await assertOwnIncident(userId, data.incidentId);
  // New tasks go to the top of the list.
  const top = await db.task.aggregate({ where: { userId, isDone: false }, _min: { sortOrder: true } });
  const sortOrder = (top._min.sortOrder ?? 0) - 1;
  return db.task.create({ data: { ...data, dueDate: toDate(data.dueDate), userId, sortOrder }, select: { id: true } });
}

/** Saves a new order for the user's tasks: `ids` in display order. Ids that aren't the user's are ignored. */
export async function reorderTasks(userId: string, input: unknown) {
  const { ids } = parseOrThrow(z.object({ ids: z.array(z.string().min(1).max(25)).max(MAX_TASKS) }), input);
  const db = getDb();
  const owned = new Set(
    (await db.task.findMany({ where: { userId, id: { in: ids } }, select: { id: true } })).map((t) => t.id),
  );
  await db.$transaction(ids.filter((id) => owned.has(id)).map((id, index) => db.task.update({ where: { id }, data: { sortOrder: index } })));
}

export async function updateTask(userId: string, id: string, input: unknown) {
  const data = parseOrThrow(taskUpdateSchema, input);
  await assertOwnTask(userId, id);
  await assertOwnIncident(userId, data.incidentId);
  await getDb().task.update({
    where: { id },
    data: {
      ...data,
      dueDate: toDate(data.dueDate),
      ...(data.isDone !== undefined ? { completedAt: data.isDone ? new Date() : null } : {}),
    },
  });
}

export async function deleteTask(userId: string, id: string) {
  await assertOwnTask(userId, id);
  await getDb().task.delete({ where: { id } });
}
