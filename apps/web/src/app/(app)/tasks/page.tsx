import type { Metadata } from "next";
import { requireUser } from "@/backend/auth/guards";
import { listTasks, type TaskFilter } from "@/backend/services/tasks/tasks";
import TasksView from "@/frontend/views/tasks";

export const metadata: Metadata = { title: "Tasks" };

export default async function TasksPage({ searchParams }: { searchParams: Promise<{ filter?: string }> }) {
  const user = await requireUser();
  const f = (await searchParams).filter;
  const filter: TaskFilter = f === "done" || f === "all" ? f : "open";
  return <TasksView filter={filter} data={await listTasks(user.id, filter)} />;
}
