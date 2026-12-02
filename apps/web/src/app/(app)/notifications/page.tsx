import type { Metadata } from "next";
import { requireUser } from "@/backend/auth/guards";
import { listNotifications } from "@/backend/services/notifications/notifications";
import NotificationsView from "@/frontend/views/notifications";

export const metadata: Metadata = { title: "Notifications" };

export default async function NotificationsPage() {
  const user = await requireUser();
  return <NotificationsView items={await listNotifications(user.id)} />;
}
