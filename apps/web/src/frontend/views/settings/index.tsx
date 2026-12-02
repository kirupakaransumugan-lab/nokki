import Link from "next/link";
import { AlertChannelsSection, DataSection, IntegrationsSection, ProfileSection } from "@/frontend/components/settings/settings-sections";
import { StorageSection } from "@/frontend/components/settings/storage-section";
import { PageHeader } from "@/frontend/components/ui/ui";

type Webhook = { path: string; secret: string | null; signed: boolean };

type Settings = {
  profile: { name: string; email: string; timezone: string; plan: string; role: string; createdAt: string };
  timezones: string[];
  encryptionReady: boolean;
  s3Ready: boolean;
  availability: { email: boolean; telegram: boolean; discord: boolean };
  channels: { id: string; type: "email" | "telegram" | "discord"; target: string; isEnabled: boolean; verifiedAt: string | null }[];
  integrations: { id: string; provider: "vercel" | "netlify" | "railway" | "github" | "aws_amplify"; teamId: string | null; status: string; lastSyncedAt: string | null; projectCount: number; webhook: Webhook | null }[];
};

const SECTIONS = [
  ["profile", "Profile"],
  ["integrations", "Integrations"],
  ["alerts", "Alert channels"],
  ["storage", "Storage & backups"],
  ["data", "Your data"],
  ["danger", "Danger zone"],
] as const;

export default function SettingsView({ data, origin }: { data: Settings; origin: string }) {
  return (
    <div className="space-y-6">
      <PageHeader title="Settings" subtitle="Profile, integrations, alert channels, storage and your data." />
      <nav aria-label="Settings sections" className="flex flex-wrap gap-2">
        {SECTIONS.map(([id, label]) => (
          <Link key={id} href={`#${id}`} className="rounded-full border border-white/10 px-4 py-2 text-sm hover:border-accent/50">
            {label}
          </Link>
        ))}
      </nav>
      <ProfileSection profile={data.profile} timezones={data.timezones} />
      <IntegrationsSection integrations={data.integrations} encryptionReady={data.encryptionReady} origin={origin} />
      <AlertChannelsSection channels={data.channels} availability={data.availability} encryptionReady={data.encryptionReady} />
      <StorageSection s3Ready={data.s3Ready} isAdmin={data.profile.role === "admin"} />
      <DataSection email={data.profile.email} />
    </div>
  );
}
