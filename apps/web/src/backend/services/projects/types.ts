// Pure types: safe for `import type` from frontend code.

export type ProjectType = "web_app" | "api" | "full_stack" | "website" | "mobile" | "other";
export type ProjectTab = "all" | "active" | "archived";
export type ProjectSort = "updated" | "created" | "name";
export type ProjectHealth = "healthy" | "degraded" | "down" | "paused" | "pending";

export type ProjectCard = {
  id: string;
  name: string;
  description: string | null;
  type: ProjectType;
  icon: string;
  status: "active" | "archived";
  repoUrl: string | null;
  monitorId: string | null;
  /** from the linked uptime monitor; null when no monitor is linked */
  health: ProjectHealth | null;
  /** from the linked GitHub repo; null when not linked/synced */
  commits30d: number | null;
  pullRequests: number | null;
  issues: number | null;
  /** 30 daily commit counts, oldest first (all zeros until GitHub is synced) */
  activity: number[];
  updatedAt: string;
};

export type ProjectListResult = {
  projects: ProjectCard[];
  counts: Record<ProjectTab, number>;
  monitors: { id: string; name: string }[];
};
