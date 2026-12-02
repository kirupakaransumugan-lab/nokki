import { CircleAlert, CircleCheck, CircleHelp, TriangleAlert } from "lucide-react";

export type OverallStatus = "operational" | "degraded" | "outage" | "unknown";

const BANNER: Record<OverallStatus, { text: string; className: string; icon: typeof CircleCheck }> = {
  operational: { text: "All systems operational", className: "bg-success/15 text-success border-success/30", icon: CircleCheck },
  degraded: { text: "Some systems are degraded", className: "bg-accent-2/15 text-accent-2 border-accent-2/30", icon: TriangleAlert },
  outage: { text: "Some systems are down", className: "bg-danger/15 text-danger border-danger/30", icon: CircleAlert },
  unknown: { text: "Status is being checked", className: "bg-white/10 text-text border-white/15", icon: CircleHelp },
};

export function OverallBanner({ status }: { status: OverallStatus }) {
  const { text, className, icon: Icon } = BANNER[status];
  return (
    <div role="status" className={`flex items-center gap-3 rounded-2xl border px-5 py-4 text-lg font-semibold ${className}`}>
      <Icon className="h-6 w-6" aria-hidden="true" />
      {text}
    </div>
  );
}

export function overallFrom(statuses: string[]): OverallStatus {
  if (statuses.length === 0) return "unknown";
  if (statuses.includes("down")) return "outage";
  if (statuses.includes("degraded")) return "degraded";
  return statuses.every((s) => s === "up") ? "operational" : "unknown";
}
