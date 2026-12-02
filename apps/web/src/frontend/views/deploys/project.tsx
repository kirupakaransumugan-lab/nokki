import Link from "next/link";
import { ArrowLeft, ExternalLink } from "lucide-react";
import type { DeployRow } from "@/backend/services/deploys/deploys";
import { BarChart } from "@/frontend/components/ui/charts";
import { ProviderLogo } from "@/frontend/components/shared/provider-logo";
import { Card, PageHeader, StatTile, StatusChip } from "@/frontend/components/ui/ui";
import { formatBuild, timeAgo } from "@/frontend/lib/format";

type Props = {
  data: {
    project: {
      id: string;
      name: string;
      provider: "vercel" | "netlify" | "railway" | "github" | "aws_amplify";
      productionUrl: string | null;
      repository: { fullName: string; htmlUrl: string } | null;
      monitors: { id: string; name: string; status: string }[];
    };
    stats: { count: number; successPct: number | null; avgBuildMs: number | null };
    history: { label: string; ok: number; failed: number }[];
    deployments: DeployRow[];
    failures: DeployRow[];
  };
};

/** Deploy project detail: production URL, history chart, failures, links. */
export default function DeployProjectView({ data }: Props) {
  const { project } = data;
  return (
    <div className="space-y-6">
      <Link href="/deploys" className="inline-flex items-center gap-2 text-text/80 hover:text-white">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" /> All deployments
      </Link>
      <PageHeader
        title={<span className="flex items-center gap-3"><ProviderLogo provider={project.provider} className="h-8 w-8" />{project.name}</span>}
        subtitle={
          project.productionUrl ? (
            <a href={project.productionUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 hover:underline">
              {project.productionUrl} <ExternalLink className="h-4 w-4" aria-hidden="true" />
            </a>
          ) : (
            "No production URL yet"
          )
        }
      />

      <div className="grid gap-5 sm:grid-cols-3">
        <StatTile label="Deploys" value={data.stats.count} hint="most recent 100" />
        <StatTile label="Success rate" value={data.stats.successPct === null ? "—" : `${data.stats.successPct}%`} />
        <StatTile label="Avg build time" value={formatBuild(data.stats.avgBuildMs)} />
      </div>

      <Card title="Deploy history (30 days)">
        <BarChart data={data.history.map((h) => ({ label: h.label, a: h.ok, b: h.failed }))} aLabel="Successful" bLabel="Failed" />
      </Card>

      <div className="grid gap-6 xl:grid-cols-[2fr_1fr]">
        <Card title="Recent deployments">
          <ul className="divide-y divide-white/5">
            {data.deployments.slice(0, 20).map((d) => (
              <li key={d.id} className="flex flex-wrap items-center gap-3 py-3">
                <StatusChip status={d.status} />
                <span className="min-w-0 flex-1 truncate">{d.commitMessage ?? d.branch}</span>
                <span className="text-sm text-text-muted capitalize">{d.environment}</span>
                <span className="text-sm text-text-muted">{formatBuild(d.buildMs)}</span>
                <span className="text-sm text-text-muted">{timeAgo(d.createdAt)}</span>
              </li>
            ))}
            {data.deployments.length === 0 && <li className="py-3 text-text/80">No deployments yet.</li>}
          </ul>
        </Card>
        <div className="space-y-6">
          <Card title="Recent failures">
            {data.failures.length === 0 ? (
              <p className="text-text/80">No failed deploys. 🎉</p>
            ) : (
              <ul className="space-y-3">
                {data.failures.map((d) => (
                  <li key={d.id} className="rounded-2xl border border-danger/30 p-3">
                    <p className="truncate font-medium">{d.commitMessage ?? d.branch}</p>
                    <p className="text-sm text-text-muted">{d.branch} · {timeAgo(d.createdAt)}</p>
                  </li>
                ))}
              </ul>
            )}
          </Card>
          <Card title="Linked">
            <p className="text-text-muted">Repository</p>
            <p className="mb-3">{project.repository ? <a href={project.repository.htmlUrl} target="_blank" rel="noreferrer" className="text-accent hover:underline">{project.repository.fullName}</a> : "Not linked"}</p>
            <p className="text-text-muted">Monitors</p>
            {project.monitors.length === 0 ? (
              <p>None. <Link href="/uptime" className="text-accent hover:underline">Add a monitor</Link> for {project.productionUrl ?? "this site"}.</p>
            ) : (
              <ul className="space-y-1">
                {project.monitors.map((m) => (
                  <li key={m.id} className="flex items-center gap-2"><StatusChip status={m.status} /><Link href={`/uptime/${m.id}`} className="hover:underline">{m.name}</Link></li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
