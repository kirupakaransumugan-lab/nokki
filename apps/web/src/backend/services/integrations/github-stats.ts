/**
 * Pure helpers for the GitHub sync (no I/O, so they're unit tested in github-stats.test.ts).
 */

/** Counts items per UTC day ("YYYY-MM-DD") using one of their ISO timestamp fields. Items before `since` are ignored. */
export function countByDay<T>(items: T[], dateOf: (item: T) => string | null | undefined, since: Date): Map<string, number> {
  const sinceKey = since.toISOString().slice(0, 10);
  const perDay = new Map<string, number>();
  for (const item of items) {
    const day = dateOf(item)?.slice(0, 10);
    if (!day || day < sinceKey) continue;
    perDay.set(day, (perDay.get(day) ?? 0) + 1);
  }
  return perDay;
}

/** Merges per-day PR and review counts into rows for github_daily_stats. */
export function mergeDailyStats(
  pullRequests: Map<string, number>,
  codeReviews: Map<string, number>,
): { day: string; pullRequests: number; codeReviews: number }[] {
  const days = new Set([...pullRequests.keys(), ...codeReviews.keys()]);
  return [...days].sort().map((day) => ({ day, pullRequests: pullRequests.get(day) ?? 0, codeReviews: codeReviews.get(day) ?? 0 }));
}
