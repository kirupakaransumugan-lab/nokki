import "server-only";
import { z } from "zod";
import { getDb, type Prisma } from "@pingboard/db";
import { ServiceError } from "@/backend/lib/errors/service-error";
import { parseOrThrow } from "@/backend/lib/errors/zod";
import { syncIntegration } from "@/backend/services/integrations/sync";
import { weeklyBuckets } from "./weeks";

const DAY_MS = 86_400_000;
const HISTORY_WEEKS = 22; // matches the GitHub sync window

// ---------------------------------------------------------------- list

export type RepoSort = "pushed" | "stars" | "name" | "commits";
export type RepoFilter = "all" | "pinned" | "public" | "private";

const SORTS: RepoSort[] = ["pushed", "stars", "name", "commits"];
const FILTERS: RepoFilter[] = ["all", "pinned", "public", "private"];
const pick = <T extends string>(allowed: readonly T[], v: unknown, fallback: T): T =>
  typeof v === "string" && (allowed as readonly string[]).includes(v) ? (v as T) : fallback;

export function parseRepoQuery(p: Record<string, string | string[] | undefined>) {
  return {
    q: typeof p.q === "string" ? p.q.trim().slice(0, 100) : "",
    sort: pick(SORTS, p.sort, "pushed"),
    filter: pick(FILTERS, p.filter, "all"),
  };
}

export type RepoListItem = {
  id: string;
  fullName: string;
  description: string | null;
  language: string | null;
  stars: number;
  openIssues: number;
  isPrivate: boolean;
  isPinned: boolean;
  pushedAt: string | null;
  htmlUrl: string;
  commits30d: number;
  projectCount: number;
};

const FILTER_WHERE: Record<RepoFilter, Prisma.RepositoryWhereInput> = {
  all: {},
  pinned: { isPinned: true },
  public: { isPrivate: false },
  private: { isPrivate: true },
};

export async function listRepos(userId: string, query: ReturnType<typeof parseRepoQuery>) {
  const db = getDb();
  const since = new Date(Date.now() - 30 * DAY_MS);
  const [repos, github, counts] = await Promise.all([
    db.repository.findMany({
      where: { userId, ...FILTER_WHERE[query.filter], ...(query.q ? { fullName: { contains: query.q } } : {}) },
      include: { _count: { select: { projects: true } } },
      take: 300,
    }),
    db.integration.findFirst({ where: { userId, provider: "github" }, select: { id: true, status: true, lastSyncedAt: true } }),
    db.repository.groupBy({ by: ["isPrivate"], where: { userId }, _count: { _all: true } }),
  ]);

  const commits = repos.length
    ? await db.commitDailyStat.groupBy({
        by: ["repositoryId"],
        where: { repositoryId: { in: repos.map((r) => r.id) }, day: { gte: since } },
        _sum: { commits: true },
      })
    : [];
  const commitsById = new Map(commits.map((c) => [c.repositoryId, c._sum.commits ?? 0]));

  const items: RepoListItem[] = repos.map((r) => ({
    id: r.id,
    fullName: r.fullName,
    description: r.description,
    language: r.language,
    stars: r.stars,
    openIssues: r.openIssues,
    isPrivate: r.isPrivate,
    isPinned: r.isPinned,
    pushedAt: r.pushedAt?.toISOString() ?? null,
    htmlUrl: r.htmlUrl,
    commits30d: commitsById.get(r.id) ?? 0,
    projectCount: r._count.projects,
  }));

  const by: Record<RepoSort, (a: RepoListItem, b: RepoListItem) => number> = {
    pushed: (a, b) => (b.pushedAt ?? "").localeCompare(a.pushedAt ?? ""),
    stars: (a, b) => b.stars - a.stars,
    name: (a, b) => a.fullName.localeCompare(b.fullName),
    commits: (a, b) => b.commits30d - a.commits30d,
  };
  // Pinned repos always come first, then the chosen order.
  items.sort((a, b) => Number(b.isPinned) - Number(a.isPinned) || by[query.sort](a, b));

  const total = counts.reduce((n, c) => n + c._count._all, 0);
  return {
    query,
    items,
    counts: {
      all: total,
      private: counts.find((c) => c.isPrivate)?._count._all ?? 0,
      public: counts.find((c) => !c.isPrivate)?._count._all ?? 0,
    },
    github: github ? { id: github.id, status: github.status, lastSyncedAt: github.lastSyncedAt?.toISOString() ?? null } : null,
  };
}

// ---------------------------------------------------------------- detail

export async function getRepoDetail(userId: string, id: string) {
  const db = getDb();
  const repo = await db.repository.findFirst({
    where: { id, userId },
    include: {
      projects: { select: { id: true, name: true, monitor: { select: { id: true, status: true } } } },
      deployProjects: { select: { id: true, name: true, productionUrl: true, integration: { select: { provider: true } } } },
      tasks: { where: { isDone: false }, orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }], take: 10, select: { id: true, title: true, priority: true } },
    },
  });
  if (!repo) throw new ServiceError(404, "Repository not found.");

  const since = new Date(Date.now() - HISTORY_WEEKS * 7 * DAY_MS);
  const [stats, deployments] = await Promise.all([
    db.commitDailyStat.findMany({ where: { repositoryId: repo.id, day: { gte: since } }, select: { day: true, commits: true } }),
    db.deployment.findMany({
      where: { project: { repositoryId: repo.id, integration: { userId } } },
      orderBy: { createdAt: "desc" },
      take: 10,
      select: { id: true, status: true, branch: true, commitMessage: true, createdAt: true, url: true, project: { select: { id: true, name: true } } },
    }),
  ]);

  const perDay = new Map(stats.map((s) => [s.day.toISOString().slice(0, 10), s.commits]));
  const sumSince = (days: number) => {
    const key = new Date(Date.now() - days * DAY_MS).toISOString().slice(0, 10);
    return [...perDay].reduce((n, [day, c]) => (day >= key ? n + c : n), 0);
  };
  const activeDays = [...perDay.values()].filter((c) => c > 0).length;

  return {
    repo: {
      id: repo.id,
      fullName: repo.fullName,
      description: repo.description,
      language: repo.language,
      stars: repo.stars,
      openIssues: repo.openIssues,
      isPrivate: repo.isPrivate,
      isPinned: repo.isPinned,
      defaultBranch: repo.defaultBranch,
      pushedAt: repo.pushedAt?.toISOString() ?? null,
      htmlUrl: repo.htmlUrl,
    },
    stats: { commits7d: sumSince(7), commits30d: sumSince(30), activeDays },
    weekly: weeklyBuckets(perDay, HISTORY_WEEKS, new Date()),
    projects: repo.projects.map((p) => ({ id: p.id, name: p.name, monitorId: p.monitor?.id ?? null, status: p.monitor?.status ?? null })),
    deployProjects: repo.deployProjects.map((d) => ({ id: d.id, name: d.name, productionUrl: d.productionUrl, provider: d.integration.provider })),
    deployments: deployments.map((d) => ({
      id: d.id,
      status: d.status,
      branch: d.branch,
      commitMessage: d.commitMessage,
      createdAt: d.createdAt.toISOString(),
      url: d.url,
      projectId: d.project.id,
      project: d.project.name,
    })),
    tasks: repo.tasks,
  };
}

// ---------------------------------------------------------------- actions

export async function setRepoPinned(userId: string, id: string, input: unknown) {
  const { isPinned } = parseOrThrow(z.object({ isPinned: z.boolean() }), input);
  const { count } = await getDb().repository.updateMany({ where: { id, userId }, data: { isPinned } });
  if (count === 0) throw new ServiceError(404, "Repository not found.");
  return { isPinned };
}

/** "Sync now" on the Repos page: re-runs the GitHub integration's sync. */
export async function syncRepos(userId: string) {
  const github = await getDb().integration.findFirst({ where: { userId, provider: "github" }, select: { id: true } });
  if (!github) throw new ServiceError(404, "Connect GitHub in Settings first.");
  try {
    return await syncIntegration(github.id);
  } catch (err) {
    throw new ServiceError(422, err instanceof Error ? err.message : "Sync failed.");
  }
}
