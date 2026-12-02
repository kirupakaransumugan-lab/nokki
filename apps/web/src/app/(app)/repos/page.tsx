import type { Metadata } from "next";
import { requireUser } from "@/backend/auth/guards";
import { listRepos, parseRepoQuery } from "@/backend/services/repos/repos";
import ReposView from "@/frontend/views/repos";

export const metadata: Metadata = { title: "Repositories" };

export default async function ReposPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const user = await requireUser();
  return <ReposView data={await listRepos(user.id, parseRepoQuery(await searchParams))} />;
}
