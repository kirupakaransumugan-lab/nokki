import Link from "next/link";
import { Code2, ExternalLink, GitCommitHorizontal, Lock, Search, Star, CircleAlert } from "lucide-react";
import type { RepoFilter, RepoListItem, RepoSort } from "@/backend/services/repos/repos";
import { RepoPinButton, RepoSyncButton } from "@/frontend/components/repos/repo-actions";
import { btn, EmptyState, inputClass, PageHeader, PillTabs } from "@/frontend/components/ui/ui";
import { timeAgo } from "@/frontend/lib/format";

type Props = {
  data: {
    query: { q: string; sort: RepoSort; filter: RepoFilter };
    items: RepoListItem[];
    counts: { all: number; public: number; private: number };
    github: { id: string; status: string; lastSyncedAt: string | null } | null;
  };
};

const SORT_LABELS: Record<RepoSort, string> = { pushed: "Last push", commits: "Commits (30d)", stars: "Stars", name: "Name" };

/** Repos list (README page list): synced GitHub repositories with search, filters, sort and pinning. */
export default function ReposView({ data }: Props) {
  const { query } = data;
  const href = (next: Partial<typeof query>) => {
    const merged = { ...query, ...next };
    const params = new URLSearchParams();
    if (merged.q) params.set("q", merged.q);
    if (merged.sort !== "pushed") params.set("sort", merged.sort);
    if (merged.filter !== "all") params.set("filter", merged.filter);
    const qs = params.toString();
    return qs ? `/repos?${qs}` : "/repos";
  };

  if (!data.github) {
    return (
      <div className="space-y-6">
        <PageHeader title="Repositories" subtitle="Your GitHub repositories, commits and linked projects." />
        <EmptyState
          title="Connect GitHub to see your repositories"
          action={<Link href="/settings#integrations" className={btn.primary}>Connect GitHub</Link>}
        >
          PingBoard syncs your repositories, commit activity, open issues and pull requests every 10 minutes.
        </EmptyState>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Repositories"
        subtitle={`Synced from GitHub ${timeAgo(data.github.lastSyncedAt)}${data.github.status !== "active" ? " · last sync had a problem, see Settings" : ""}.`}
        actions={<RepoSyncButton />}
      />

      <div className="flex flex-wrap items-center gap-3">
        <PillTabs
          active={query.filter}
          items={[
            { key: "all", label: "All", href: href({ filter: "all" }), count: data.counts.all },
            { key: "pinned", label: "Pinned", href: href({ filter: "pinned" }) },
            { key: "public", label: "Public", href: href({ filter: "public" }), count: data.counts.public },
            { key: "private", label: "Private", href: href({ filter: "private" }), count: data.counts.private },
          ]}
        />
        <form action="/repos" role="search" className="relative ml-auto w-full sm:w-72">
          <Search className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-text-muted" aria-hidden="true" />
          <label htmlFor="repo-q" className="sr-only">Search repositories</label>
          <input id="repo-q" name="q" type="search" defaultValue={query.q} placeholder="Search repositories…" className={`${inputClass} pl-11`} />
          {query.sort !== "pushed" && <input type="hidden" name="sort" value={query.sort} />}
          {query.filter !== "all" && <input type="hidden" name="filter" value={query.filter} />}
        </form>
      </div>

      <p className="flex flex-wrap items-center gap-2 text-sm text-text-muted">
        Sort:
        {(Object.keys(SORT_LABELS) as RepoSort[]).map((s) => (
          <Link
            key={s}
            href={href({ sort: s })}
            aria-current={query.sort === s ? "true" : undefined}
            className={`rounded-full px-3 py-1 ${query.sort === s ? "bg-white/10 text-white" : "hover:text-white"}`}
          >
            {SORT_LABELS[s]}
          </Link>
        ))}
      </p>

      {data.items.length === 0 ? (
        <EmptyState title={query.q || query.filter !== "all" ? "No repositories match" : "No repositories synced yet"}>
          {query.q || query.filter !== "all" ? (
            <Link href="/repos" className="text-accent hover:underline">Clear filters</Link>
          ) : (
            "Click Sync now, or wait for the next automatic sync."
          )}
        </EmptyState>
      ) : (
        <ul className="grid gap-4 lg:grid-cols-2">
          {data.items.map((r) => (
            <li key={r.id} className="flex gap-4 rounded-3xl border border-accent/20 bg-white/[0.03] p-5">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-accent/20">
                <Code2 className="h-6 w-6 text-accent" aria-hidden="true" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <Link href={`/repos/${r.id}`} className="truncate text-lg font-medium hover:underline">{r.fullName}</Link>
                  {r.isPrivate && <Lock className="h-4 w-4 shrink-0 text-text-muted" aria-label="Private" />}
                </div>
                {r.description && <p className="mt-1 line-clamp-2 text-text/80">{r.description}</p>}
                <p className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-text-muted">
                  {r.language && <span>{r.language}</span>}
                  <span className="inline-flex items-center gap-1"><Star className="h-4 w-4" aria-hidden="true" />{r.stars}</span>
                  <span className="inline-flex items-center gap-1"><CircleAlert className="h-4 w-4" aria-hidden="true" />{r.openIssues} open</span>
                  <span className="inline-flex items-center gap-1"><GitCommitHorizontal className="h-4 w-4" aria-hidden="true" />{r.commits30d} commits (30d)</span>
                  {r.projectCount > 0 && <span>{r.projectCount} project{r.projectCount === 1 ? "" : "s"}</span>}
                  <span>pushed {timeAgo(r.pushedAt)}</span>
                </p>
              </div>
              <div className="flex shrink-0 flex-col gap-2">
                <RepoPinButton id={r.id} isPinned={r.isPinned} name={r.fullName} />
                <a href={r.htmlUrl} target="_blank" rel="noreferrer" aria-label={`Open ${r.fullName} on GitHub`} className={btn.icon}>
                  <ExternalLink className="h-4 w-4" />
                </a>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
