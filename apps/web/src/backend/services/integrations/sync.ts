import "server-only";
import { getDb } from "@pingboard/db";
import { decryptSecret } from "@/backend/lib/crypto/secrets";
import { syncGitHub } from "./github";
import { fetchProviderData, ProviderAuthError } from "./providers";

/**
 * deploys.sync / github.sync (PRD section 8): pulls data for one integration and upserts it.
 * Upserts key on external ids, so running it repeatedly is safe (idempotent).
 */
export async function syncIntegration(integrationId: string): Promise<{ projects: number; deployments: number }> {
  const db = getDb();
  const integration = await db.integration.findUnique({ where: { id: integrationId } });
  if (!integration) throw new Error("Integration not found");

  try {
    const token = decryptSecret(integration.tokenEnc);
    let result = { projects: 0, deployments: 0 };

    if (integration.provider === "github") {
      const gh = await syncGitHub(integration.userId, token);
      result = { projects: gh.repos, deployments: 0 };
    } else {
      const data = await fetchProviderData(integration.provider, token, integration.teamId);
      for (const p of data) {
        const project = await db.deployProject.upsert({
          where: { integrationId_externalId: { integrationId, externalId: p.externalId } },
          create: { integrationId, externalId: p.externalId, name: p.name, productionUrl: p.productionUrl },
          update: { name: p.name, productionUrl: p.productionUrl },
        });
        for (const d of p.deploys) {
          await db.deployment.upsert({
            where: { externalId: d.externalId },
            create: { ...d, projectId: project.id },
            update: { status: d.status, readyAt: d.readyAt, buildMs: d.buildMs, url: d.url },
          });
          result.deployments++;
        }
      }
      result.projects = data.length;
    }

    await db.integration.update({ where: { id: integrationId }, data: { status: "active", lastSyncedAt: new Date() } });
    return result;
  } catch (err) {
    await db.integration.update({
      where: { id: integrationId },
      data: { status: err instanceof ProviderAuthError ? "revoked" : "error" },
    });
    throw err;
  }
}

/** Every 10 min from the scheduler: sync every integration whose token hasn't been rejected. */
export async function syncAllIntegrations(): Promise<void> {
  const due = await getDb().integration.findMany({ where: { status: { not: "revoked" } }, select: { id: true } });
  for (const { id } of due) {
    await syncIntegration(id).catch((err) => console.error("[sync] failed:", err instanceof Error ? err.message : err));
  }
}
