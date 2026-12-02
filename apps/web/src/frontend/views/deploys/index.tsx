import Link from "next/link";
import { ExternalLink, GitBranch } from "lucide-react";
import type { DeployFilters, DeployRow } from "@/backend/services/deploys/deploys";
import { PROVIDER_NAMES as PROVIDER_LABEL, ProviderLogo } from "@/frontend/components/shared/provider-logo";
import { EmptyState, PageHeader, PillTabs, StatTile, StatusChip, btn } from "@/frontend/components/ui/ui";
import { formatBuild, timeAgo } from "@/frontend/lib/format";

type Props = {
  filters: DeployFilters;
  data: {
    connected: boolean;
    stats: { count: number; successPct: number | null; avgBuildMs: number | null };
    deployments: DeployRow[];
    projects: { id: string; name: string; provider: "vercel" | "netlify" | "railway" | "github" | "aws_amplify"; deployments: number; productionUrl: string | null }[];
  };
};

function href(filters: DeployFilters, key: keyof DeployFilters, value: string) {
  const next = { ...filters, [key]: value };
  const qs = new URLSearchParams(Object.entries(next).filter(([, v]) => v !== "all")).toString();
  return qs ? `/deploys?${qs}` : "/deploys";
}

/** Deployments list (PRD F-09): stats, filters, table. */
export default function DeploysView({ filters, data }: Props) {
  if (!data.connected) {
    return (
      <div className="space-y-6">
        <PageHeader title="Deployments" subtitle="Every deploy from Vercel, Netlify, Railway and AWS Amplify in one list." />
        <EmptyState title="No hosting provider connected" action={<Link href="/settings#integrations" className={btn.primary}>Connect a provider</Link>}>
          Connect Vercel, Netlify, Railway or AWS Amplify in Settings and your projects and deployments sync automatically every 10 minutes.
        </EmptyState>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Deployments" subtitle="Every deploy from your connected providers. Syncs every 10 minutes." />

      <div className="grid gap-5 sm:grid-cols-3">
        <StatTile label="Deploys (30 days)" value={data.stats.count} />
        <StatTile label="Success rate" value={data.stats.successPct === null ? "—" : `${data.stats.successPct}%`} />
        <StatTile label="Avg build time" value={formatBuild(data.stats.avgBuildMs)} />
      </div>

      <div className="flex flex-wrap gap-3">
        <PillTabs active={filters.status} items={(["all", "ready", "building", "error"] as const).map((s) => ({ key: s, label: s === "all" ? "All" : s === "ready" ? "Ready" : s === "building" ? "Building" : "Failed", href: href(filters, "status", s) }))} />
        <PillTabs active={filters.env} items={(["all", "production", "preview"] as const).map((e) => ({ key: e, label: e === "all" ? "All envs" : e[0]!.toUpperCase() + e.slice(1), href: href(filters, "env", e) }))} />
        <PillTabs active={filters.provider} items={(["all", "vercel", "netlify", "railway", "aws_amplify"] as const).map((p) => ({ key: p, label: p === "all" ? "All providers" : PROVIDER_LABEL[p], href: href(filters, "provider", p) }))} />
      </div>

      {data.projects.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {data.projects.map((p) => (
            <Link key={p.id} href={`/deploys/${p.id}`} className="inline-flex items-center gap-2 rounded-full border border-white/10 px-4 py-2 text-sm hover:border-accent/50">
              <ProviderLogo provider={p.provider} className="h-4 w-4" /> {p.name}
              <span className="text-text-muted">{p.deployments}</span>
            </Link>
          ))}
        </div>
      )}

      {data.deployments.length === 0 ? (
        <EmptyState title="No deployments match these filters." />
      ) : (
        <div className="overflow-x-auto rounded-3xl border border-accent/20 bg-white/[0.03]">
          <table className="w-full min-w-[760px] text-left text-[15px]">
            <thead className="border-b border-white/10 text-text-muted">
              <tr>
                <th className="px-5 py-3 font-normal">Project</th>
                <th className="px-3 py-3 font-normal">Status</th>
                <th className="px-3 py-3 font-normal">Commit</th>
                <th className="px-3 py-3 font-normal">Env</th>
                <th className="px-3 py-3 font-normal">Build</th>
                <th className="px-3 py-3 font-normal">When</th>
                <th className="px-5 py-3"><span className="sr-only">Open</span></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {data.deployments.map((d) => (
                <tr key={d.id}>
                  <td className="px-5 py-3">
                    <Link href={`/deploys/${d.projectId}`} className="inline-flex items-center gap-2 font-medium hover:underline">
                      <ProviderLogo provider={d.provider} className="h-4 w-4" /> {d.project}
                    </Link>
                  </td>
                  <td className="px-3 py-3"><StatusChip status={d.status} /></td>
                  <td className="max-w-xs px-3 py-3">
                    <p className="truncate">{d.commitMessage ?? "—"}</p>
                    <p className="inline-flex items-center gap-1 text-sm text-text-muted"><GitBranch className="h-3.5 w-3.5" aria-hidden="true" />{d.branch}{d.commitSha ? ` · ${d.commitSha.slice(0, 7)}` : ""}</p>
                  </td>
                  <td className="px-3 py-3 capitalize">{d.environment}</td>
                  <td className="px-3 py-3">{formatBuild(d.buildMs)}</td>
                  <td className="px-3 py-3 text-text/80">{timeAgo(d.createdAt)}</td>
                  <td className="px-5 py-3">
                    {d.url && (
                      <a href={d.url} target="_blank" rel="noreferrer" aria-label={`Open ${d.project} deployment`} className="text-text/80 hover:text-white">
                        <ExternalLink className="h-4 w-4" />
                      </a>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
