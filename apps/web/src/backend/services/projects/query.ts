import type { ProjectSort, ProjectTab, ProjectType } from "./types";

const TABS: ProjectTab[] = ["all", "active", "archived"];
const SORTS: ProjectSort[] = ["updated", "created", "name"];
const TYPES: ProjectType[] = ["web_app", "api", "full_stack", "website", "mobile", "other"];

const pick = <T extends string>(allowed: readonly T[], value: unknown, fallback: T): T =>
  typeof value === "string" && (allowed as readonly string[]).includes(value) ? (value as T) : fallback;

/** Reads ?tab=&sort=&type=&q= safely; unknown values fall back to defaults. */
export function parseProjectQuery(params: Record<string, string | string[] | undefined>) {
  const q = typeof params.q === "string" ? params.q.trim().slice(0, 100) : "";
  return {
    tab: pick(TABS, params.tab, "all"),
    sort: pick(SORTS, params.sort, "updated"),
    type: pick<ProjectType | "all">([...TYPES, "all"], params.type, "all"),
    q,
  };
}
