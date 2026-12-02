import Link from "next/link";
import { Plus } from "lucide-react";
import type { UptimeSummary } from "@/backend/services/dashboard/types";

const RADIUS = 80;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export function UptimeStatusPanel({ data }: { data: UptimeSummary }) {
  const filled = ((data.overallPct ?? 0) / 100) * CIRCUMFERENCE;
  const rows = [
    { label: "Operational", value: data.operational, dot: "bg-success" },
    { label: "Degraded", value: data.degraded, dot: "bg-accent-2" },
    { label: "Down", value: data.down, dot: "bg-danger" },
  ];

  return (
    <section className="flex flex-col rounded-3xl border border-accent/20 bg-white/[0.03] p-6" aria-labelledby="uptime-title">
      <div className="flex items-center justify-between">
        <h2 id="uptime-title" className="text-[22px] font-semibold">
          Uptime Status
        </h2>
        <Link href="/uptime" className="text-accent hover:underline">
          Manage
        </Link>
      </div>

      {data.monitorCount === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center py-10 text-center">
          <p className="text-lg text-text/80">You&apos;re not monitoring any sites yet.</p>
          <Link
            href="/uptime"
            className="mt-5 inline-flex h-12 items-center gap-2 rounded-xl bg-linear-to-b from-[#dccfff] to-[#b9a2ff] px-6 font-semibold text-bg"
          >
            <Plus className="h-5 w-5" aria-hidden="true" />
            Add your first monitor
          </Link>
        </div>
      ) : (
        <div className="mt-6 flex flex-col items-center gap-8 sm:flex-row sm:justify-around">
          <div className="relative h-48 w-48 shrink-0">
            <svg viewBox="0 0 200 200" className="h-full w-full -rotate-90" aria-hidden="true">
              <defs>
                <linearGradient id="uptime-ring" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#c9b8ff" />
                  <stop offset="100%" stopColor="#8b5cf6" />
                </linearGradient>
              </defs>
              <circle cx="100" cy="100" r={RADIUS} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="18" />
              {data.overallPct !== null && (
                <circle
                  cx="100"
                  cy="100"
                  r={RADIUS}
                  fill="none"
                  stroke="url(#uptime-ring)"
                  strokeWidth="18"
                  strokeLinecap="round"
                  strokeDasharray={`${filled} ${CIRCUMFERENCE}`}
                />
              )}
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-3xl font-semibold">{data.overallPct === null ? "—" : `${data.overallPct}%`}</span>
              <span className="text-text/80">Uptime</span>
            </div>
          </div>

          <ul className="w-full max-w-[200px] space-y-5 text-lg">
            {rows.map((r) => (
              <li key={r.label} className="flex items-center gap-3">
                <span className={`h-3.5 w-3.5 rounded-full ${r.dot}`} aria-hidden="true" />
                <span className="flex-1">{r.label}</span>
                <span className="font-medium">{r.value}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
