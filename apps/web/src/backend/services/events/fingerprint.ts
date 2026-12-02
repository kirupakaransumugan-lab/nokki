import "server-only";
import { createHash } from "node:crypto";
import { getDb } from "@pingboard/db";

/**
 * A short hash of everything signed-in pages show that changes without the user doing anything:
 * monitor statuses, open incidents, recent deployments and integration syncs.
 * It deliberately ignores last_checked_at, otherwise every routine check would refresh the page.
 * Cheap: four indexed queries, polled every few seconds per open tab by /api/events.
 */
export async function liveFingerprint(userId: string): Promise<string> {
  const db = getDb();
  const [monitors, incidents, deployments, integrations] = await Promise.all([
    db.monitor.findMany({ where: { userId }, select: { id: true, status: true }, orderBy: { id: "asc" } }),
    db.incident.aggregate({
      where: { monitor: { userId }, resolvedAt: null },
      _count: { _all: true },
      _max: { startedAt: true },
    }),
    db.deployment.findMany({
      where: { project: { integration: { userId } } },
      orderBy: { createdAt: "desc" },
      take: 10,
      select: { id: true, status: true },
    }),
    db.integration.aggregate({ where: { userId }, _max: { lastSyncedAt: true }, _count: { _all: true } }),
  ]);

  const parts = [
    monitors.map((m) => `${m.id}:${m.status}`).join(","),
    `${incidents._count._all}@${incidents._max.startedAt?.getTime() ?? 0}`,
    deployments.map((d) => `${d.id}:${d.status}`).join(","),
    `${integrations._count._all}@${integrations._max.lastSyncedAt?.getTime() ?? 0}`,
  ];
  return createHash("sha1").update(parts.join("|")).digest("hex");
}
