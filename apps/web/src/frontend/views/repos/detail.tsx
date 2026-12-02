import Link from "next/link";
import { ArrowLeft, ExternalLink, Lock } from "lucide-react";
import { RepoPinButton } from "@/frontend/components/repos/repo-actions";
import { ProviderLogo } from "@/frontend/components/shared/provider-logo";
import { BarChart } from "@/frontend/components/ui/charts";
import { Card, PageHeader, StatTile, StatusChip } from "@/frontend/components/ui/ui";
import { timeAgo } from "@/frontend/lib/format";

type Provider = "vercel" | "netlify" | "railway" | "github" | "aws_amplify";
type Props = {
  data: {
    repo: {
      id: string;
      fullName: string;
      description: string | null;
      language: string | null;
      stars: number;
      openIssues: number;
      isPrivate: boolean;
      isPinned: boolean;
      defaultBranch: string;
      pushedAt: string | null;
      htmlUrl: string;
    };
    stats: { commits7d: number; commits30d: number; activeDays: number };
    weekly: { label: string; start: string; count: number }[];
    projects: { id: string; name: string; monitorId: string | null; status: string | null }[];
    deployProjects: { id: string; name: string; productionUrl: string | null; provider: Provider }[];
    deployments: { id: string; status: string; branch: string; commitMessage: string | null; createdAt: string; url: string | null; projectId: string; project: string }[];
    tasks: { id: string; title: string; priority: "low" | "medium" | "high" }[];
  };
};

/** Repo detail: commit activity, stats, linked projects / deploys / monitors and open tasks. */
export default function RepoDetailView({ data }: Props) {
  const { repo } = data;
  return (
    <div className="space-y-6">
      <Link href="/repos" className="inline-flex items-center gap-2 text-text/80 hover:text-white">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" /> All repositories
      </Link>
      <PageHeader
        title={
          <span className="flex items-center gap-3">
            {repo.fullName}
            {repo.isPrivate && <Lock className="h-6 w-6 text-text-muted" aria-label="Private" />}
          </span>
        }
        subtitle={repo.description ?? `${repo.language ?? "Repository"} · default branch ${repo.defaultBranch}`}
        actions={
          <div className="flex items-center gap-2">
            <RepoPinButton id={repo.id} isPinned={repo.isPinned} name={repo.fullName} />
            <a href={repo.htmlUrl} target="_blank" rel="noreferrer" className="inline-flex h-11 items-center gap-2 rounded-xl border border-white/15 px-4 hover:border-white/30">
              GitHub <ExternalLink className="h-4 w-4" aria-hidden="true" />
            </a>
          </div>
        }
      />

      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile label="Commits (7 days)" value={data.stats.commits7d} hint="by you" />
        <StatTile label="Commits (30 days)" value={data.stats.commits30d} hint={`${data.stats.activeDays} active days in 22 weeks`} />
        <StatTile label="Open issues" value={repo.openIssues} hint="includes open PRs (GitHub counts them together)" />
        <StatTile label="Stars" value={repo.stars} hint={`last push ${timeAgo(repo.pushedAt)}`} />
      </div>

      <Card title="Your commits per week (22 weeks)">
        <BarChart data={data.weekly.map((w) => ({ label: w.label, a: w.count }))} aLabel="Commits" />
      </Card>

      <div className="grid gap-6 xl:grid-cols-[2fr_1fr]">
        <Card title="Recent deployments">
          {data.deployments.length === 0 ? (
            <p className="text-text/80">
              {data.deployProjects.length === 0
                ? "No hosting project is linked to this repository yet."
                : "No deployments synced yet for the linked hosting projects."}
            </p>
          ) : (
            <ul className="divide-y divide-white/5">
              {data.deployments.map((d) => (
                <li key={d.id} className="flex flex-wrap items-center gap-3 py-3">
                  <StatusChip status={d.status} />
                  <span className="min-w-0 flex-1 truncate">{d.commitMessage ?? d.branch}</span>
                  <Link href={`/deploys/${d.projectId}`} className="text-sm text-text-muted hover:underline">{d.project}</Link>
                  <span className="text-sm text-text-muted">{timeAgo(d.createdAt)}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <div className="space-y-6">
          <Card title="Linked">
            <p className="text-text-muted">Projects</p>
            {data.projects.length === 0 ? (
              <p className="mb-3">None. Set this repo&apos;s URL on a <Link href="/projects" className="text-accent hover:underline">project</Link> to link it.</p>
            ) : (
              <ul className="mb-3 space-y-1">
                {data.projects.map((p) => (
                  <li key={p.id} className="flex items-center gap-2">
                    {p.status && <StatusChip status={p.status} />}
                    <Link href={p.monitorId ? `/uptime/${p.monitorId}` : `/projects?q=${encodeURIComponent(p.name)}`} className="hover:underline">{p.name}</Link>
                  </li>
                ))}
              </ul>
            )}
            <p className="text-text-muted">Hosting</p>
            {data.deployProjects.length === 0 ? (
              <p>Not linked.</p>
            ) : (
              <ul className="space-y-1">
                {data.deployProjects.map((d) => (
                  <li key={d.id} className="flex items-center gap-2">
                    <ProviderLogo provider={d.provider} className="h-4 w-4" />
                    <Link href={`/deploys/${d.id}`} className="hover:underline">{d.name}</Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card title="Open tasks">
            {data.tasks.length === 0 ? (
              <p className="text-text/80">No open tasks for this repository.</p>
            ) : (
              <ul className="space-y-2">
                {data.tasks.map((t) => (
                  <li key={t.id} className="flex items-center gap-2">
                    <span className={`h-2 w-2 rounded-full ${t.priority === "high" ? "bg-danger" : t.priority === "medium" ? "bg-accent-2" : "bg-text-muted"}`} aria-hidden="true" />
                    <span className="truncate">{t.title}</span>
                    <span className="sr-only">({t.priority} priority)</span>
                  </li>
                ))}
              </ul>
            )}
            <Link href="/tasks" className="mt-3 inline-block text-sm text-accent hover:underline">All tasks →</Link>
          </Card>
        </div>
      </div>
    </div>
  );
}
