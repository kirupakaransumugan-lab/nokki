import type { Metadata } from "next";
import { requireUser } from "@/backend/auth/guards";
import { getSettings } from "@/backend/services/settings/settings";
import SettingsView from "@/frontend/views/settings";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  const user = await requireUser();
  return <SettingsView data={await getSettings(user.id)} />;
}
