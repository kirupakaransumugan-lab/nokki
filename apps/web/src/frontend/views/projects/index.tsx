import type { ProjectListResult, ProjectSort, ProjectTab, ProjectType } from "@/backend/services/projects/types";
import { NewProjectButton } from "@/frontend/components/projects/project-actions";
import { ProjectCardView } from "@/frontend/components/projects/project-card";
import { ProjectToolbar } from "@/frontend/components/projects/project-toolbar";

type Props = {
  data: ProjectListResult;
  query: { tab: ProjectTab; sort: ProjectSort; type: ProjectType | "all"; q: string };
};

export default function ProjectsView({ data, query }: Props) {
  const filtered = query.q || query.type !== "all" || query.tab !== "all";

  return (
    <div className="space-y-7">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-4xl font-bold tracking-tight sm:text-[42px]">Projects</h1>
          <p className="mt-1 text-xl text-text/85">Manage all your projects, repos and deployments in one place.</p>
        </div>
        <NewProjectButton monitors={data.monitors} />
      </div>

      <ProjectToolbar counts={data.counts} tab={query.tab} sort={query.sort} type={query.type} />

      {query.q && (
        <p className="text-text/80">
          Showing results for <span className="font-medium text-text">&ldquo;{query.q}&rdquo;</span>
        </p>
      )}

      {data.projects.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-white/15 px-6 py-16 text-center">
          <p className="text-xl font-medium">{filtered ? "No projects match these filters." : "No projects yet."}</p>
          <p className="mt-2 text-text/80">
            {filtered
              ? "Try another tab, type or search."
              : "Create your first project, then link its GitHub repo and an uptime monitor."}
          </p>
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {data.projects.map((p) => (
            <ProjectCardView key={p.id} project={p} monitors={data.monitors} />
          ))}
        </div>
      )}
    </div>
  );
}
