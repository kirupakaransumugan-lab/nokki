import Link from "next/link";
import type { DashboardOverview } from "@/backend/services/dashboard/types";
import { DateRange } from "@/frontend/components/dashboard/date-range";
import { GitHubActivityPanel } from "@/frontend/components/dashboard/github-activity";
import { MyProjectsPanel, RecentDeploymentsPanel } from "@/frontend/components/dashboard/lists";
import { StatCards } from "@/frontend/components/dashboard/stat-cards";
import { UptimeStatusPanel } from "@/frontend/components/dashboard/uptime-status";

/** Overview dashboard (PRD F-02): bento grid of stats, GitHub activity, uptime, deployments and projects. */
export default function DashboardView({ user, data }: { user: { name: string }; data: DashboardOverview }) {
  const firstName = user.name.split(" ")[0] || "there";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-4xl font-bold tracking-tight sm:text-[42px]">
            Welcome back, <span className="text-accent">{firstName}</span>{" "}
            <span role="img" aria-label="waving hand">
              👋
            </span>
          </h1>
          <p className="mt-1 text-xl text-text/85">Here&apos;s what&apos;s happening with your projects.</p>
        </div>
        <DateRange value={data.range} />
      </div>

      {data.uptime.monitorCount === 0 && data.projects.length === 0 && (
        <Link
          href="/onboarding"
          className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-accent/40 bg-linear-to-r from-[#6a37e0]/30 to-[#9b6bff]/10 px-6 py-5 hover:border-accent/70"
        >
          <span>
            <span className="block text-lg font-semibold">Finish setting up your workspace</span>
            <span className="text-text/80">Create a project, connect a host and add your first monitor. About two minutes.</span>
          </span>
          <span className="font-semibold text-accent">Get started →</span>
        </Link>
      )}

      <StatCards stats={data.stats} />

      <div className="grid gap-6 xl:grid-cols-[1.45fr_1fr]">
        <GitHubActivityPanel data={data.github} rangeLabel={data.rangeLabel} />
        <UptimeStatusPanel data={data.uptime} />
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <RecentDeploymentsPanel items={data.deployments} connected={data.hasIntegrations} />
        <MyProjectsPanel items={data.projects} />
      </div>
    </div>
  );
}
