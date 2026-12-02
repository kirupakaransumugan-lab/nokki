import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireUser } from "@/backend/auth/guards";
import { ServiceError } from "@/backend/lib/errors/service-error";
import { getDeployProject } from "@/backend/services/deploys/deploys";
import DeployProjectView from "@/frontend/views/deploys/project";

export const metadata: Metadata = { title: "Deploy project" };

export default async function DeployProjectPage({ params }: { params: Promise<{ projectId: string }> }) {
  const user = await requireUser();
  const data = await getDeployProject(user.id, (await params).projectId).catch((err) => {
    if (err instanceof ServiceError && err.status === 404) notFound();
    throw err;
  });
  return <DeployProjectView data={data} />;
}
