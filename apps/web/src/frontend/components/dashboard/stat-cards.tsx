import { Activity, ArrowDown, ArrowUp, Code2, Rocket, SquareCheckBig } from "lucide-react";
import type { Stat, StatKey } from "@/backend/services/dashboard/types";

const ICONS: Record<StatKey, { icon: typeof Code2; tile: string; color: string }> = {
  projects: { icon: Code2, tile: "bg-accent/20", color: "text-accent" },
  deployments: { icon: Rocket, tile: "bg-accent-2/20", color: "fill-accent-2 text-accent-2" },
  uptime: { icon: Activity, tile: "bg-accent/20", color: "text-accent" },
  tasks: { icon: SquareCheckBig, tile: "bg-accent/30", color: "text-white" },
};

export function StatCards({ stats }: { stats: Stat[] }) {
  return (
    <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
      {stats.map((s) => {
        const { icon: Icon, tile, color } = ICONS[s.key];
        const up = s.trend?.direction === "up";
        return (
          <article key={s.key} className="flex items-center gap-5 rounded-3xl border border-accent/20 bg-white/[0.03] p-5">
            <span className={`flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl ${tile}`}>
              <Icon className={`h-8 w-8 ${color}`} aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[17px] text-text/90">{s.label}</p>
              <p className="mt-1 text-[32px] leading-none font-semibold">{s.value}</p>
            </div>
            {s.trend && (
              <span
                className={`flex items-center gap-1 self-end rounded-lg px-2 py-1 text-sm font-medium ${
                  up ? "bg-success/10 text-success" : "bg-accent-2/10 text-accent-2"
                }`}
              >
                {up ? <ArrowUp className="h-4 w-4" aria-hidden="true" /> : <ArrowDown className="h-4 w-4" aria-hidden="true" />}
                <span className="sr-only">{up ? "Up" : "Down"} </span>
                {s.trend.value}
              </span>
            )}
          </article>
        );
      })}
    </div>
  );
}
