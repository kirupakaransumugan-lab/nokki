import { UptimeStrip } from "@/frontend/components/ui/charts";
import { StatusChip } from "@/frontend/components/ui/ui";
import { OverallBanner, type OverallStatus } from "@/frontend/components/status-pages/status-badge-banner";
import { formatDateTime, formatDuration } from "@/frontend/lib/format";
import { BRAND } from "@/frontend/lib/brand";

type Props = {
  data: {
    title: string;
    logoUrl: string | null;
    overall: OverallStatus;
    services: { name: string; status: string; days: { day: string; pct: number | null }[]; uptime90d: number | null }[];
    incidents: { id: string; service: string; startedAt: string; resolvedAt: string | null }[];
  };
};

/** Public status page /s/[slug] (PRD F-11): banner, per-service 90-day bars, incident history. */
export default function PublicStatusView({ data }: Props) {
  return (
    <div className="min-h-screen bg-bg px-4 py-12 sm:px-8">
      <div className="mx-auto max-w-3xl space-y-8">
        <header className="flex items-center gap-4">
          {data.logoUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={data.logoUrl} alt="" className="h-12 w-12 rounded-xl object-contain" />
          )}
          <h1 className="text-3xl font-bold sm:text-4xl">{data.title}</h1>
        </header>

        <OverallBanner status={data.overall} />

        <section aria-labelledby="services" className="rounded-3xl border border-white/10 bg-surface p-6">
          <h2 id="services" className="sr-only">Services</h2>
          {data.services.length === 0 && <p className="text-text/80">No services listed yet.</p>}
          <ul className="space-y-7">
            {data.services.map((s) => (
              <li key={s.name}>
                <div className="mb-2 flex items-center justify-between gap-3">
                  <span className="text-lg font-medium">{s.name}</span>
                  <span className="flex items-center gap-3">
                    <span className="text-sm text-text-muted">{s.uptime90d === null ? "—" : `${s.uptime90d}% uptime`}</span>
                    <StatusChip status={s.status} />
                  </span>
                </div>
                <UptimeStrip days={s.days} height={32} />
                <div className="mt-1 flex justify-between text-xs text-text-muted">
                  <span>90 days ago</span>
                  <span>Today</span>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="history" className="rounded-3xl border border-white/10 bg-surface p-6">
          <h2 id="history" className="text-xl font-semibold">Incident history (30 days)</h2>
          {data.incidents.length === 0 ? (
            <p className="mt-3 text-text/80">No incidents reported.</p>
          ) : (
            <ul className="mt-4 divide-y divide-white/5">
              {data.incidents.map((i) => (
                <li key={i.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                  <span>
                    <span className="font-medium">{i.service}</span> was unavailable
                    <span className="block text-sm text-text-muted">{formatDateTime(i.startedAt)}</span>
                  </span>
                  <span className="flex items-center gap-3 text-sm">
                    {formatDuration((i.resolvedAt ? new Date(i.resolvedAt).getTime() : Date.now()) - new Date(i.startedAt).getTime())}
                    <StatusChip status={i.resolvedAt ? "resolved" : "open"} label={i.resolvedAt ? "Resolved" : "Ongoing"} />
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <footer className="text-center text-sm text-text-muted">Powered by {BRAND.name}</footer>
      </div>
    </div>
  );
}
