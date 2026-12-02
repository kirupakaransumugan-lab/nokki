import type { Metadata } from "next";
import { requireUser } from "@/backend/auth/guards";
import { listIncidents, type IncidentFilter } from "@/backend/services/incidents/incidents";
import IncidentsView from "@/frontend/views/incidents";

export const metadata: Metadata = { title: "Incidents" };

export default async function IncidentsPage({ searchParams }: { searchParams: Promise<{ filter?: string }> }) {
  const user = await requireUser();
  const f = (await searchParams).filter;
  const filter: IncidentFilter = f === "open" || f === "resolved" ? f : "all";
  const data = await listIncidents(user.id, filter);
  return <IncidentsView filter={filter} incidents={data.incidents} counts={data.counts} />;
}
