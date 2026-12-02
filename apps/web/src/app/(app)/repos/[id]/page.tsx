import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireUser } from "@/backend/auth/guards";
import { ServiceError } from "@/backend/lib/errors/service-error";
import { getRepoDetail } from "@/backend/services/repos/repos";
import RepoDetailView from "@/frontend/views/repos/detail";

export const metadata: Metadata = { title: "Repository" };

export default async function RepoDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const data = await getRepoDetail(user.id, (await params).id).catch((err) => {
    if (err instanceof ServiceError && err.status === 404) notFound();
    throw err;
  });
  return <RepoDetailView data={data} />;
}
