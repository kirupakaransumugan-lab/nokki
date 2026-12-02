import type { Metadata } from "next";
import { requireUser } from "@/backend/auth/guards";
import { listMonitorsForUser } from "@/backend/services/uptime/monitors";
import UptimeView from "@/frontend/views/uptime";

export const metadata: Metadata = { title: "Uptime" };

export default async function UptimePage() {
  const user = await requireUser();
  const monitors = await listMonitorsForUser(user.id);
  return <UptimeView monitors={monitors} />;
}
