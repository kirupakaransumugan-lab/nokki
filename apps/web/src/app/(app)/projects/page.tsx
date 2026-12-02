import type { Metadata } from "next";
import { requireUser } from "@/backend/auth/guards";
import { listProjectsForUser } from "@/backend/services/projects/projects";
import { parseProjectQuery } from "@/backend/services/projects/query";
import ProjectsView from "@/frontend/views/projects";

export const metadata: Metadata = { title: "Projects" };

export default async function ProjectsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await requireUser();
  const query = parseProjectQuery(await searchParams);
  const data = await listProjectsForUser(user.id, query);
  return <ProjectsView data={data} query={query} />;
}
