import type { TaskFilter, TaskRow } from "@/backend/services/tasks/tasks";
import { TaskManager } from "@/frontend/components/tasks/task-manager";
import { EmptyState, PageHeader, PillTabs } from "@/frontend/components/ui/ui";

type Props = {
  filter: TaskFilter;
  data: { tasks: TaskRow[]; counts: Record<TaskFilter, number>; incidents: { id: string; label: string }[] };
};

export default function TasksView({ filter, data }: Props) {
  const tabs = [
    { key: "open", label: "Open", href: "/tasks", count: data.counts.open },
    { key: "done", label: "Done", href: "/tasks?filter=done", count: data.counts.done },
    { key: "all", label: "All", href: "/tasks?filter=all", count: data.counts.all },
  ];
  return (
    <div className="space-y-6">
      <PageHeader title="Tasks" subtitle="Your to-dos, next to the problems they fix." />
      <PillTabs items={tabs} active={filter} />
      <TaskManager tasks={data.tasks} incidents={data.incidents} />
      {data.tasks.length === 0 && (
        <EmptyState title={filter === "done" ? "Nothing completed yet." : filter === "open" ? "All clear. No open tasks." : "No tasks yet."}>
          Add a task above. You can link it to an incident so the fix sits next to the outage.
        </EmptyState>
      )}
    </div>
  );
}
