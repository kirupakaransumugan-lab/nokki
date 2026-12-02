import { CircleAlert, Clock, Code2, GitPullRequest } from "lucide-react";
import type { ProjectCard as Project } from "@/backend/services/projects/types";
import { GitHubIcon } from "@/frontend/components/landing/icons";
import { ProjectMenu } from "./project-actions";
import { HEALTH_STYLES, PROJECT_TYPE_LABELS, projectIcon } from "./project-meta";

function timeAgo(iso: string) {
  const minutes = Math.round((Date.now() - new Date(iso).getTime()) / 60_000);
  if (minutes < 1) return "just now";
  const rtf = new Intl.RelativeTimeFormat("en", { numeric: "auto", style: "short" });
  if (minutes < 60) return rtf.format(-minutes, "minute");
  if (minutes < 1440) return rtf.format(-Math.round(minutes / 60), "hour");
  return rtf.format(-Math.round(minutes / 1440), "day");
}

/** 30 bars of daily commits. Flat dots when there's no activity yet. */
function ActivityBars({ values }: { values: number[] }) {
  const max = Math.max(...values, 0);
  return (
    <div role="img" aria-label={`Commit activity, last 30 days: ${values.reduce((a, b) => a + b, 0)} commits`} className="flex h-9 items-end gap-[3px]">
      {values.map((v, i) => (
        <span
          key={i}
          className={`flex-1 rounded-full ${v > 0 ? "bg-linear-to-t from-[#6a37e0] to-[#b9a2ff]" : "bg-white/10"}`}
          style={{ height: max > 0 && v > 0 ? `${Math.max(20, (v / max) * 100)}%` : "18%" }}
        />
      ))}
    </div>
  );
}

export function ProjectCardView({ project, monitors }: { project: Project; monitors: { id: string; name: string }[] }) {
  const Icon = projectIcon(project.icon);
  const health = project.health ? HEALTH_STYLES[project.health] : null;
  const stats = [
    { label: "Commits", value: project.commits30d, icon: Code2 },
    { label: "PRs", value: project.pullRequests, icon: GitPullRequest },
    { label: "Issues", value: project.issues, icon: CircleAlert },
  ];

  return (
    <article
      className={`flex flex-col rounded-3xl border border-accent/25 bg-linear-to-br from-white/[0.05] to-white/[0.01] p-6 ${
        project.status === "archived" ? "opacity-70" : ""
      }`}
    >
      <div className="flex items-start gap-4">
        <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-accent/15">
          <Icon className="h-8 w-8 text-accent" aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-[22px] font-semibold">{project.name}</h3>
          <p className="truncate text-[15px] text-text/80">{project.description ?? "No description"}</p>
        </div>
        <div className="flex flex-col items-end gap-1">
          {project.repoUrl ? (
            <a href={project.repoUrl} target="_blank" rel="noreferrer" aria-label={`${project.name} on GitHub`} className="text-text/85 hover:text-white">
              <GitHubIcon className="h-6 w-6" />
            </a>
          ) : (
            <span className="h-6" />
          )}
          <ProjectMenu project={project} monitors={monitors} />
        </div>
      </div>

      <div className="mt-2 flex min-h-8 justify-end gap-2">
        {project.status === "archived" && <span className="rounded-full bg-white/10 px-3 py-1 text-sm">Archived</span>}
        {health && (
          <span className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-[15px] font-medium ${health.chip}`}>
            <span className={`h-2.5 w-2.5 rounded-full ${health.dot}`} aria-hidden="true" />
            {health.label}
          </span>
        )}
      </div>

      <dl className="mt-3 grid grid-cols-3 divide-x divide-white/10 rounded-2xl border border-white/10 bg-white/[0.02] py-3">
        {stats.map(({ label, value, icon: StatIcon }) => (
          <div key={label} className="flex items-center justify-center gap-2.5 px-2">
            <StatIcon className="h-6 w-6 shrink-0 text-accent" aria-hidden="true" />
            <div>
              <dd className="text-lg leading-tight font-semibold">{value ?? "—"}</dd>
              <dt className="text-[13px] text-text/80">{label}</dt>
            </div>
          </div>
        ))}
      </dl>

      <div className="mt-5">
        <ActivityBars values={project.activity} />
      </div>

      <div className="mt-5 flex items-center justify-between text-[15px] text-text/85">
        <span className="flex items-center gap-2">
          <Clock className="h-4 w-4" aria-hidden="true" />
          Updated {timeAgo(project.updatedAt)}
        </span>
        <span className="rounded-lg bg-accent/15 px-3 py-1">{PROJECT_TYPE_LABELS[project.type]}</span>
      </div>
    </article>
  );
}
