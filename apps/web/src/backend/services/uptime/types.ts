// Pure types: safe for `import type` from frontend code.

export type MonitorStatusValue = "up" | "down" | "degraded" | "paused" | "pending";

export type MonitorRow = {
  id: string;
  name: string;
  url: string;
  method: "GET" | "HEAD" | "POST";
  intervalSec: number;
  status: MonitorStatusValue;
  lastCheckedAt: string | null;
  lastResponseMs: number | null;
  lastError: string | null;
  /** % of successful checks in the last 30 days, null when there are no checks yet */
  uptime30d: number | null;
  hasOpenIncident: boolean;
};
