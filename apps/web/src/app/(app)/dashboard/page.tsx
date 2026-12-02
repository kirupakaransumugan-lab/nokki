import type { Metadata } from "next";
import { requireUser } from "@/backend/auth/guards";
import { getDashboardOverview, parseRange } from "@/backend/services/dashboard/overview";
import DashboardView from "@/frontend/views/dashboard";

export const metadata: Metadata = { title: "Dashboard" };

export default async function DashboardPage({ searchParams }: { searchParams: Promise<{ range?: string }> }) {
  const user = await requireUser();
  const range = parseRange((await searchParams).range);
  const data = await getDashboardOverview(user.id, range);
  return <DashboardView user={user} data={data} />;
}
