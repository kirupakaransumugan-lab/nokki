// Shape of the Overview page data. Pure types: safe for `import type` from frontend.

export type RangeKey = "24h" | "7d" | "30d" | "90d";

/** null = not enough data to compare with the previous period */
export type Trend = { value: string; direction: "up" | "down" } | null;

export type StatKey = "projects" | "deployments" | "uptime" | "tasks";
export type Stat = { key: StatKey; label: string; value: string; trend: Trend };

export type HeatmapWeek = { start: string; levels: number[] }; // 7 levels (Sun..Sat), each 0-4

export type GitHubActivity = {
  connected: boolean;
  githubLogin: string | null;
  contributions: number;
  trend: Trend;
  weeks: HeatmapWeek[];
  /** null = GitHub not connected (pullRequests / codeReviews come from github_daily_stats) */
  totals: { commits: number; pullRequests: number | null; issues: number; codeReviews: number | null };
};

export type UptimeSummary = {
  monitorCount: number;
  overallPct: number | null;
  operational: number;
  degraded: number;
  down: number;
};

export type Provider = "vercel" | "netlify" | "railway" | "github" | "aws_amplify";
export type DeployStatus = "ready" | "building" | "error";
export type RecentDeployment = {
  id: string;
  project: string;
  provider: Provider;
  status: DeployStatus;
  deployedAt: string;
  url: string | null;
};

export type ProjectHealth = "healthy" | "degraded" | "down" | "paused" | "pending";
export type ProjectSummary = {
  id: string;
  name: string;
  type: "web_app" | "api" | "full_stack" | "website" | "mobile" | "other";
  icon: string;
  health: ProjectHealth | null;
  /** set when the project has an uptime monitor; the dashboard links to its detail page */
  monitorId: string | null;
};

export type DashboardOverview = {
  range: RangeKey;
  rangeLabel: string;
  stats: Stat[];
  github: GitHubActivity;
  uptime: UptimeSummary;
  hasIntegrations: boolean;
  deployments: RecentDeployment[];
  projects: ProjectSummary[];
};
