import Link from "next/link";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import type { ResponsePoint, ResponseRange } from "@/backend/services/uptime/monitor-detail";
import { LineChart, UptimeStrip } from "@/frontend/components/ui/charts";
import { Card, PageHeader, PillTabs, StatTile, StatusChip } from "@/frontend/components/ui/ui";
import { formatDateTime, formatDuration, timeAgo } from "@/frontend/lib/format";
import { BadgeSnippet } from "@/frontend/components/uptime/badge-snippet";

type Props = {
  range: ResponseRange;
  data: {
    monitor: {
      id: string;
      name: string;
      url: string;
      method: string;
      intervalSec: number;
      timeoutMs: number;
      expectedStatus: number;
      keyword: string | null;
      status: string;
      lastCheckedAt: string | null;
      sslExpiresAt: string | null;
    };
    uptime30d: number | null;
    strip: { day: string; pct: number | null }[];
    series: ResponsePoint[];
    recent: { id: string; ok: boolean; statusCode: number | null; responseMs: number | null; error: string | null; checkedAt: string }[];
    incidents: { id: string; cause: string; startedAt: string; resolvedAt: string | null }[];
  };
};

/** Monitor detail (PRD page list): 90-day strip, response chart (avg + p95), recent checks, incidents. */
export default function MonitorDetailView({ range, data }: Props) {
  const { monitor } = data;
  const base = `/uptime/${monitor.id}`;
  const avg = data.series.flatMap((p) => (p.avg === null ? [] : [p.avg]));

  return (
    <div className="space-y-6">
      <Link href="/uptime" className="inline-flex items-center gap-2 text-text/80 hover:text-white">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" /> All monitors
      </Link>
      <PageHeader
        title={<span className="flex flex-wrap items-center gap-3">{monitor.name} <StatusChip status={monitor.status} /></span>}
        subtitle={
          <a href={monitor.url} target="_blank" rel="noreferrer" className="hover:underline">
            {monitor.method} {monitor.url}
          </a>
        }
      />

      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile label="30-day uptime" value={data.uptime30d === null ? "—" : `${data.uptime30d}%`} />
        <StatTile label="Avg response" value={avg.length ? `${Math.round(avg.reduce((a, b) => a + b, 0) / avg.length)} ms` : "—"} hint={`over ${range}`} />
        <StatTile label="Last checked" value={<span className="text-2xl">{timeAgo(monitor.lastCheckedAt)}</span>} hint={`every ${monitor.intervalSec / 60} min`} />
        <StatTile
          label="SSL certificate"
          value={<span className="flex items-center gap-2 text-2xl"><ShieldCheck className="h-6 w-6 text-accent" aria-hidden="true" />{monitor.sslExpiresAt ? new Date(monitor.sslExpiresAt).toLocaleDateString() : "—"}</span>}
          hint={monitor.sslExpiresAt ? "expires (checked daily)" : "checked daily for https sites"}
        />
      </div>

      <Card title="Uptime, last 90 days">
        <UptimeStrip days={data.strip} />
        <div className="mt-2 flex justify-between text-xs text-text-muted">
          <span>90 days ago</span>
          <span>Today</span>
        </div>
      </Card>

      <Card
        title="Response time"
        action={
          <PillTabs
            active={range}
            items={[
              { key: "24h", label: "24h", href: base },
              { key: "7d", label: "7d", href: `${base}?range=7d` },
              { key: "30d", label: "30d", href: `${base}?range=30d` },
            ]}
          />
        }
      >
        <LineChart unit=" ms" series={["Average", "p95"]} data={data.series.map((p) => ({ label: p.label, values: [p.avg, p.p95] }))} />
      </Card>

      <div className="grid gap-6 xl:grid-cols-[2fr_1fr]">
        <Card title="Recent checks">
          {data.recent.length === 0 ? (
            <p className="text-text/80">No checks yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[15px]">
                <thead className="text-text-muted">
                  <tr>
                    <th className="pb-2 font-normal">Result</th>
                    <th className="pb-2 font-normal">Status</th>
                    <th className="pb-2 font-normal">Response</th>
                    <th className="pb-2 font-normal">Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {data.recent.map((c) => (
                    <tr key={c.id}>
                      <td className="py-2.5 pr-4">
                        <StatusChip status={c.ok ? "up" : "down"} label={c.ok ? "OK" : "Failed"} />
                        {c.error && <p className="mt-1 max-w-xs truncate text-sm text-danger">{c.error}</p>}
                      </td>
                      <td className="py-2.5 pr-4">{c.statusCode ?? "—"}</td>
                      <td className="py-2.5 pr-4">{c.responseMs === null ? "—" : `${c.responseMs} ms`}</td>
                      <td className="py-2.5 text-text/80">{formatDateTime(c.checkedAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        <div className="space-y-6">
          <Card title="Incidents">
            {data.incidents.length === 0 ? (
              <p className="text-text/80">No incidents. 🎉</p>
            ) : (
              <ul className="space-y-3">
                {data.incidents.map((i) => (
                  <li key={i.id}>
                    <Link href={`/incidents/${i.id}`} className="block rounded-2xl border border-white/10 p-3 hover:border-accent/40">
                      <div className="flex items-center justify-between gap-2">
                        <StatusChip status={i.resolvedAt ? "resolved" : "open"} />
                        <span className="text-sm text-text-muted">
                          {formatDuration((i.resolvedAt ? new Date(i.resolvedAt).getTime() : Date.now()) - new Date(i.startedAt).getTime())}
                        </span>
                      </div>
                      <p className="mt-2 truncate text-sm">{i.cause}</p>
                      <p className="text-xs text-text-muted">{formatDateTime(i.startedAt)}</p>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>
          <Card title="README badge">
            <BadgeSnippet monitorId={monitor.id} />
          </Card>
          <Card title="Settings">
            <dl className="space-y-2 text-[15px]">
              <div className="flex justify-between"><dt className="text-text-muted">Expected status</dt><dd>{monitor.expectedStatus}</dd></div>
              <div className="flex justify-between"><dt className="text-text-muted">Timeout</dt><dd>{monitor.timeoutMs} ms</dd></div>
              <div className="flex justify-between"><dt className="text-text-muted">Keyword</dt><dd className="truncate">{monitor.keyword ?? "—"}</dd></div>
            </dl>
          </Card>
        </div>
      </div>
    </div>
  );
}
