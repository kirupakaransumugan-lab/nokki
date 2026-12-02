import Link from "next/link";
import { ArrowLeft, Bell, BellOff, CheckCircle2, CircleAlert, CircleCheck, CircleX } from "lucide-react";
import type { TimelineEvent } from "@/backend/services/incidents/incidents";
import { CreateTaskButton } from "@/frontend/components/incidents/create-task-button";
import { Card, PageHeader, StatTile, StatusChip } from "@/frontend/components/ui/ui";
import { formatDateTime, formatDuration } from "@/frontend/lib/format";

type Props = {
  incident: {
    id: string;
    cause: string;
    startedAt: string;
    resolvedAt: string | null;
    durationMs: number;
    monitor: { id: string; name: string; url: string };
    tasks: { id: string; title: string; isDone: boolean }[];
    events: TimelineEvent[];
  };
};

const EVENT_ICON: Record<TimelineEvent["kind"], { icon: typeof CircleCheck; className: string }> = {
  check_ok: { icon: CircleCheck, className: "text-success" },
  check_fail: { icon: CircleX, className: "text-danger" },
  opened: { icon: CircleAlert, className: "text-danger" },
  resolved: { icon: CheckCircle2, className: "text-success" },
  alert_ok: { icon: Bell, className: "text-accent" },
  alert_fail: { icon: BellOff, className: "text-accent-2" },
};

/** Incident timeline (PRD US-09). */
export default function IncidentDetailView({ incident }: Props) {
  return (
    <div className="space-y-6">
      <Link href="/incidents" className="inline-flex items-center gap-2 text-text/80 hover:text-white">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" /> All incidents
      </Link>
      <PageHeader
        title={<span className="flex flex-wrap items-center gap-3">{incident.monitor.name} outage <StatusChip status={incident.resolvedAt ? "resolved" : "open"} /></span>}
        subtitle={incident.cause}
        actions={<CreateTaskButton incidentId={incident.id} monitorName={incident.monitor.name} />}
      />

      <div className="grid gap-5 sm:grid-cols-3">
        <StatTile label="Started" value={<span className="text-xl">{formatDateTime(incident.startedAt)}</span>} />
        <StatTile label="Resolved" value={<span className="text-xl">{incident.resolvedAt ? formatDateTime(incident.resolvedAt) : "Still open"}</span>} />
        <StatTile label="Duration" value={formatDuration(incident.durationMs)} hint={incident.resolvedAt ? undefined : "and counting"} />
      </div>

      <div className="grid gap-6 xl:grid-cols-[2fr_1fr]">
        <Card title="Timeline">
          <ol className="relative space-y-4 border-l border-white/10 pl-6">
            {incident.events.map((e, i) => {
              const { icon: Icon, className } = EVENT_ICON[e.kind];
              const important = e.kind === "opened" || e.kind === "resolved";
              return (
                <li key={i} className="relative">
                  <Icon className={`absolute top-0.5 -left-[34px] h-5 w-5 rounded-full bg-bg ${className}`} aria-hidden="true" />
                  <p className={important ? "font-semibold" : "text-text/90"}>{e.text}</p>
                  <p className="text-sm text-text-muted">{formatDateTime(e.at)}</p>
                </li>
              );
            })}
          </ol>
        </Card>

        <div className="space-y-6">
          <Card title="Monitor">
            <Link href={`/uptime/${incident.monitor.id}`} className="text-lg font-medium text-accent hover:underline">
              {incident.monitor.name}
            </Link>
            <p className="mt-1 truncate text-text-muted">{incident.monitor.url}</p>
          </Card>
          <Card title="Linked tasks">
            {incident.tasks.length === 0 ? (
              <p className="text-text/80">No tasks yet. Use “Create task” to track the fix.</p>
            ) : (
              <ul className="space-y-2">
                {incident.tasks.map((t) => (
                  <li key={t.id} className="flex items-center gap-2">
                    <StatusChip status={t.isDone ? "resolved" : "pending"} label={t.isDone ? "Done" : "Open"} />
                    <Link href="/tasks?filter=all" className="truncate hover:underline">{t.title}</Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
