import { syncAllIntegrations } from "@/backend/services/integrations/sync";

/** integrations.sync: GitHub (repos, commits, PR stats) + Vercel / Netlify / Railway / Amplify deployments. */
export async function syncIntegrations() {
  await syncAllIntegrations();
  return { ok: true };
}
