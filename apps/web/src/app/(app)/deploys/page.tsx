import type { Metadata } from "next";
import { requireUser } from "@/backend/auth/guards";
import { listDeployments, parseDeployFilters } from "@/backend/services/deploys/deploys";
import DeploysView from "@/frontend/views/deploys";

export const metadata: Metadata = { title: "Deployments" };

export default async function DeploysPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await requireUser();
  const filters = parseDeployFilters(await searchParams);
  return <DeploysView filters={filters} data={await listDeployments(user.id, filters)} />;
}
