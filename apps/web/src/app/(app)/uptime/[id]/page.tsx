import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireUser } from "@/backend/auth/guards";
import { ServiceError } from "@/backend/lib/errors/service-error";
import { getMonitorDetail, parseResponseRange } from "@/backend/services/uptime/monitor-detail";
import MonitorDetailView from "@/frontend/views/uptime/detail";

export const metadata: Metadata = { title: "Monitor" };

export default async function MonitorPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ range?: string }>;
}) {
  const user = await requireUser();
  const range = parseResponseRange((await searchParams).range);
  const data = await getMonitorDetail(user.id, (await params).id, range).catch((err) => {
    if (err instanceof ServiceError && err.status === 404) notFound();
    throw err;
  });
  return <MonitorDetailView range={range} data={data} />;
}
