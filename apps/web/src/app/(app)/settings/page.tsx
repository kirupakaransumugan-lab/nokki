import type { Metadata } from "next";
import { headers } from "next/headers";
import { requireUser } from "@/backend/auth/guards";
import { getSettings } from "@/backend/services/settings/settings";
import SettingsView from "@/frontend/views/settings";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  const user = await requireUser();
  // Public origin for the webhook URLs shown in Settings (proxies set x-forwarded-*).
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return <SettingsView data={await getSettings(user.id)} origin={`${proto}://${host}`} />;
}
