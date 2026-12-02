import Link from "next/link";
import { ChevronRight, ListTodo } from "lucide-react";
import type { IncidentFilter, IncidentRow } from "@/backend/services/incidents/incidents";
import { EmptyState, PageHeader, PillTabs, StatusChip } from "@/frontend/components/ui/ui";
import { formatDateTime, formatDuration } from "@/frontend/lib/format";

type Props = { filter: IncidentFilter; incidents: IncidentRow[]; counts: Record<IncidentFilter, number> };

export default function IncidentsView({ filter, incidents, counts }: Props) {
  const tabs = [
    { key: "all", label: "All", href: "/incidents", count: counts.all },
    { key: "open", label: "Open", href: "/incidents?filter=open", count: counts.open },
    { key: "resolved", label: "Resolved", href: "/incidents?filter=resolved", count: counts.resolved },
  ];
  return (
    <div className="space-y-6">
      <PageHeader title="Incidents" subtitle="Outages detected by your monitors: two failed checks in a row open one, the next success closes it." />
      <PillTabs items={tabs} active={filter} />

      {incidents.length === 0 ? (
        <EmptyState title={filter === "open" ? "No open incidents. Everything is up." : "No incidents yet."}>
          Incidents appear here automatically when a monitored site goes down.
        </EmptyState>
      ) : (
        <ul className="space-y-3">
          {incidents.map((i) => (
            <li key={i.id}>
              <Link
                href={`/incidents/${i.id}`}
                className="flex flex-wrap items-center gap-4 rounded-3xl border border-accent/20 bg-white/[0.03] p-5 transition-colors hover:border-accent/40"
              >
                <StatusChip status={i.resolvedAt ? "resolved" : "open"} />
                <div className="min-w-0 flex-1">
                  <p className="text-lg font-semibold">{i.monitorName}</p>
                  <p className="truncate text-[15px] text-text/80">{i.cause}</p>
                </div>
                <dl className="grid grid-cols-2 gap-6 text-[15px] sm:grid-cols-3">
                  <div>
                    <dt className="text-text-muted">Started</dt>
                    <dd>{formatDateTime(i.startedAt)}</dd>
                  </div>
                  <div>
                    <dt className="text-text-muted">Duration</dt>
                    <dd>{formatDuration(i.durationMs)}{i.resolvedAt ? "" : " so far"}</dd>
                  </div>
                  <div className="hidden sm:block">
                    <dt className="text-text-muted">Tasks</dt>
                    <dd className="inline-flex items-center gap-1">
                      <ListTodo className="h-4 w-4" aria-hidden="true" /> {i.taskCount}
                    </dd>
                  </div>
                </dl>
                <ChevronRight className="h-5 w-5 text-text-muted" aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
