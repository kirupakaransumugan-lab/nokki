import "server-only";
import { getDb } from "@pingboard/db";
import { ProviderAuthError } from "./providers";

/**
 * github.sync (PRD section 8) using a personal access token:
 * repos (stars, issues, language, last push) + commits per day for the heatmap.
 */

const API = "https://api.github.com";
const HEATMAP_DAYS = 22 * 7; // PRD F-04: last 22 weeks
const MAX_REPOS_FOR_COMMITS = 30;
const MAX_COMMIT_PAGES = 3; // 300 commits per repo per sync

type GhUser = { login: string; id: number };
type GhRepo = {
  id: number;
  full_name: string;
  description: string | null;
  language: string | null;
  stargazers_count: number;
  open_issues_count: number;
  private: boolean;
  default_branch: string;
  pushed_at: string | null;
  html_url: string;
  size: number;
};
type GhCommit = { commit: { author: { date: string } | null } };

async function gh<T>(path: string, token: string): Promise<T | null> {
  const res = await fetch(`${API}${path}`, {
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      "User-Agent": "PingBoard",
    },
    signal: AbortSignal.timeout(15_000),
    cache: "no-store",
  });
  if (res.status === 401) throw new ProviderAuthError("GitHub rejected the token. Check it and try again.");
  if (res.status === 409) return null; // empty repository: no commits yet
  if (res.status === 403 && res.headers.get("x-ratelimit-remaining") === "0") throw new Error("GitHub rate limit reached; will retry on the next sync.");
  if (!res.ok) throw new Error(`GitHub API returned HTTP ${res.status} for ${path.split("?")[0]}`);
  return (await res.json()) as T;
}

/** Used when connecting: proves the token works and returns the GitHub username. */
export async function verifyGitHubToken(token: string): Promise<string> {
  const me = await gh<GhUser>("/user", token);
  if (!me?.login) throw new ProviderAuthError("GitHub didn't return a user for this token.");
  return me.login;
}

export async function syncGitHub(userId: string, token: string): Promise<{ repos: number; commits: number }> {
  const db = getDb();
  const me = await gh<GhUser>("/user", token);
  if (!me) throw new Error("GitHub user not found");

  // Remember the GitHub username (unique: skip silently if another account already uses it).
  await db.user.update({ where: { id: userId }, data: { githubLogin: me.login } }).catch(() => {});

  const repos = (await gh<GhRepo[]>("/user/repos?per_page=100&sort=pushed&affiliation=owner,collaborator", token)) ?? [];
  const saved = new Map<number, string>();
  for (const r of repos) {
    const data = {
      fullName: r.full_name.slice(0, 200),
      description: r.description,
      language: r.language?.slice(0, 50) ?? null,
      stars: r.stargazers_count,
      openIssues: r.open_issues_count,
      isPrivate: r.private,
      defaultBranch: r.default_branch.slice(0, 100),
      pushedAt: r.pushed_at ? new Date(r.pushed_at) : null,
      htmlUrl: r.html_url,
    };
    const row = await db.repository.upsert({
      where: { userId_githubId: { userId, githubId: BigInt(r.id) } },
      create: { ...data, userId, githubId: BigInt(r.id) },
      update: data,
      select: { id: true },
    });
    saved.set(r.id, row.id);
  }

  // Commits per day by this user, for the most recently pushed repos.
  const since = new Date(Date.now() - HEATMAP_DAYS * 86_400_000);
  since.setUTCHours(0, 0, 0, 0);
  const active = repos.filter((r) => r.size > 0 && r.pushed_at && new Date(r.pushed_at) >= since).slice(0, MAX_REPOS_FOR_COMMITS);
  let totalCommits = 0;

  for (const r of active) {
    const perDay = new Map<string, number>();
    for (let page = 1; page <= MAX_COMMIT_PAGES; page++) {
      const commits =
        (await gh<GhCommit[]>(
          `/repos/${r.full_name}/commits?author=${encodeURIComponent(me.login)}&since=${since.toISOString()}&per_page=100&page=${page}`,
          token,
        )) ?? [];
      for (const c of commits) {
        const day = c.commit.author?.date?.slice(0, 10);
        if (day) perDay.set(day, (perDay.get(day) ?? 0) + 1);
      }
      if (commits.length < 100) break;
    }

    const repositoryId = saved.get(r.id)!;
    // Replace the window's numbers so re-syncs never double count.
    await db.$transaction([
      db.commitDailyStat.deleteMany({ where: { repositoryId, day: { gte: since } } }),
      db.commitDailyStat.createMany({
        data: [...perDay].map(([day, commits]) => ({ repositoryId, day: new Date(`${day}T00:00:00Z`), commits })),
      }),
    ]);
    totalCommits += [...perDay.values()].reduce((a, b) => a + b, 0);
  }

  // Link projects whose GitHub URL matches a synced repo.
  const unlinked = await db.project.findMany({ where: { userId, repositoryId: null, repoUrl: { not: null } }, select: { id: true, repoUrl: true } });
  for (const p of unlinked) {
    const repo = await db.repository.findFirst({ where: { userId, htmlUrl: p.repoUrl!.replace(/\/$/, "") }, select: { id: true } });
    if (repo) await db.project.update({ where: { id: p.id }, data: { repositoryId: repo.id } });
  }

  return { repos: repos.length, commits: totalCommits };
}
