import "server-only";
import { getDb } from "@pingboard/db";

/** Progress for the 3-step onboarding checklist. */
export async function getOnboardingSteps(userId: string) {
  const db = getDb();
  const [projects, integrations, monitors] = await Promise.all([
    db.project.count({ where: { userId } }),
    db.integration.count({ where: { userId } }),
    db.monitor.count({ where: { userId } }),
  ]);
  return { projects, integrations, monitors };
}
