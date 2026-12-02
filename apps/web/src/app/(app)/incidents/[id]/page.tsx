import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireUser } from "@/backend/auth/guards";
import { ServiceError } from "@/backend/lib/errors/service-error";
import { getIncidentDetail } from "@/backend/services/incidents/incidents";
import IncidentDetailView from "@/frontend/views/incidents/detail";

export const metadata: Metadata = { title: "Incident" };

export default async function IncidentPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const incident = await getIncidentDetail(user.id, (await params).id).catch((err) => {
    if (err instanceof ServiceError && err.status === 404) notFound();
    throw err;
  });
  return <IncidentDetailView incident={incident} />;
}
