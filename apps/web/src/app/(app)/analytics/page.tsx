import type { Metadata } from "next";
import { requireUser } from "@/backend/auth/guards";
import { getAnalytics, parseAnalyticsRange } from "@/backend/services/analytics/analytics";
import AnalyticsView from "@/frontend/views/analytics";

export const metadata: Metadata = { title: "Analytics" };

export default async function AnalyticsPage({ searchParams }: { searchParams: Promise<{ range?: string }> }) {
  const user = await requireUser();
  return <AnalyticsView data={await getAnalytics(user.id, parseAnalyticsRange((await searchParams).range))} />;
}
