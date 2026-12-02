import Link from "next/link";
import { ArrowRight, Check, ExternalLink, Loader2, X } from "lucide-react";
import type { DeployStatus, ProjectHealth, ProjectSummary, RecentDeployment } from "@/backend/services/dashboard/types";
import { HEALTH_STYLES, PROJECT_TYPE_LABELS, projectIcon } from "@/frontend/components/projects/project-meta";
import { PROVIDER_NAMES, ProviderLogo } from "@/frontend/components/shared/provider-logo";

function PanelHeader({ title, href }: { title: string; href: string }) {
  return (
    <div className="flex items-center justify-between">
      <h2 className="text-[22px] font-semibold">{title}</h2>
      <Link href={href} className="flex items-center gap-1.5 text-accent hover:underline">
        View all
        <ArrowRight className="h-4 w-4" aria-hidden="true" />
      </Link>
    </div>
  );
}

function EmptyRow({ children }: { children: React.ReactNode }) {
  return (
    <p className="mt-5 rounded-2xl border border-dashed border-white/15 px-4 py-8 text-center text-text/80">{children}</p>
  );
}

const rowClass = "flex items-center gap-4 rounded-2xl border border-white/10 bg-white/[0.02] px-4 py-3";

function timeAgo(iso: string) {
  const minutes = Math.round((Date.now() - new Date(iso).getTime()) / 60_000);
  const rtf = new Intl.RelativeTimeFormat("en", { numeric: "auto", style: "short" });
  if (minutes < 60) return rtf.format(-minutes, "minute");
  if (minutes < 60 * 24) return rtf.format(-Math.round(minutes / 60), "hour");
  return rtf.format(-Math.round(minutes / (60 * 24)), "day");
}

const DEPLOY_STATUS: Record<DeployStatus, { label: string; className: string; icon: typeof Check }> = {
  ready: { label: "Success", className: "bg-success/10 text-success", icon: Check },
  building: { label: "Building", className: "bg-info/10 text-info", icon: Loader2 },
  error: { label: "Failed", className: "bg-danger/10 text-danger", icon: X },
};

export function RecentDeploymentsPanel({ items, connected }: { items: RecentDeployment[]; connected: boolean }) {
  return (
    <section className="rounded-3xl border border-accent/20 bg-white/[0.03] p-6">
      <PanelHeader title="Recent Deployments" href="/deploys" />
      {items.length === 0 ? (
        <EmptyRow>
          {connected ? (
            "No deployments yet. They'll appear here after your next deploy or sync."
          ) : (
            <>
              No hosting provider connected yet.{" "}
              <Link href="/settings#integrations" className="font-medium text-accent hover:underline">
                Connect Vercel, Netlify, Railway or AWS Amplify
              </Link>
            </>
          )}
        </EmptyRow>
      ) : (
        <ul className="mt-5 space-y-3">
          {items.map((d) => {
            const status = DEPLOY_STATUS[d.status];
            const StatusIcon = status.icon;
            return (
              <li key={d.id} className={rowClass}>
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-black/60">
                  <ProviderLogo provider={d.provider} className="h-6 w-6" />
                  <span className="sr-only">{PROVIDER_NAMES[d.provider]}</span>
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-lg font-medium">{d.project}</p>
                  <p className="text-[15px] text-text/80">Deployed {timeAgo(d.deployedAt)}</p>
                </div>
                <span className={`flex items-center gap-1.5 rounded-xl px-3 py-1.5 font-medium ${status.className}`}>
                  <StatusIcon className="h-4 w-4" aria-hidden="true" />
                  {status.label}
                </span>
                {d.url && (
                  <a
                    href={d.url}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={`Open ${d.project} deployment`}
                    className="flex h-10 w-10 items-center justify-center rounded-lg text-text/80 hover:bg-white/5 hover:text-white"
                  >
                    <ExternalLink className="h-5 w-5" aria-hidden="true" />
                  </a>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

export function MyProjectsPanel({ items }: { items: ProjectSummary[] }) {
  return (
    <section className="rounded-3xl border border-accent/20 bg-white/[0.03] p-6">
      <PanelHeader title="My Projects" href="/projects" />
      {items.length === 0 ? (
        <EmptyRow>
          No projects yet.{" "}
          <Link href="/projects" className="font-medium text-accent hover:underline">
            Create your first project
          </Link>
        </EmptyRow>
      ) : (
        <ul className="mt-5 space-y-3">
          {items.map((p) => {
            const health = p.health ? HEALTH_STYLES[p.health as ProjectHealth] : null;
            const Icon = projectIcon(p.icon);
            return (
              <li key={p.id} className={rowClass}>
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-accent/20">
                  <Icon className="h-6 w-6 text-accent" aria-hidden="true" />
                </span>
                <Link
                  href={p.monitorId ? `/uptime/${p.monitorId}` : `/projects?q=${encodeURIComponent(p.name)}`}
                  className="min-w-0 flex-1 truncate text-lg font-medium hover:underline"
                >
                  {p.name}
                </Link>
                <span className="hidden rounded-lg bg-accent/15 px-2.5 py-1 text-[15px] sm:inline">{PROJECT_TYPE_LABELS[p.type]}</span>
                {health && (
                  <span className={`flex items-center gap-2 rounded-full px-2.5 py-0.5 font-medium ${health.chip}`}>
                    <span className={`h-2.5 w-2.5 rounded-full ${health.dot}`} aria-hidden="true" />
                    {health.label}
                  </span>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
