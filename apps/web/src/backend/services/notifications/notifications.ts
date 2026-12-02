import "server-only";
import { getDb } from "@pingboard/db";

export type NotificationItem = {
  id: string;
  kind: "down" | "up" | "deploy_failed" | "alert_failed";
  title: string;
  detail: string;
  at: string;
  href: string | null;
};

/** Activity feed built from incidents, failed deploys and failed alert deliveries (last 30 days). */
export async function listNotifications(userId: string): Promise<NotificationItem[]> {
  const db = getDb();
  const since = new Date(Date.now() - 30 * 86_400_000);

  const [incidents, failedDeploys, failedAlerts] = await Promise.all([
    db.incident.findMany({
      where: { monitor: { userId }, startedAt: { gte: since } },
      orderBy: { startedAt: "desc" },
      take: 50,
      include: { monitor: { select: { name: true } } },
    }),
    db.deployment.findMany({
      where: { project: { integration: { userId } }, status: "error", createdAt: { gte: since } },
      orderBy: { createdAt: "desc" },
      take: 20,
      include: { project: { select: { id: true, name: true } } },
    }),
    db.alertEvent.findMany({
      where: { channel: { userId }, success: false, sentAt: { gte: since } },
      orderBy: { sentAt: "desc" },
      take: 20,
      include: { channel: { select: { type: true } } },
    }),
  ]);

  const items: NotificationItem[] = [
    ...incidents.map((i) => ({
      id: `down-${i.id}`,
      kind: "down" as const,
      title: `${i.monitor.name} went down`,
      detail: i.cause,
      at: i.startedAt.toISOString(),
      href: `/incidents/${i.id}`,
    })),
    ...incidents.flatMap((i) =>
      i.resolvedAt
        ? [{ id: `up-${i.id}`, kind: "up" as const, title: `${i.monitor.name} is back up`, detail: "Incident resolved", at: i.resolvedAt.toISOString(), href: `/incidents/${i.id}` }]
        : [],
    ),
    ...failedDeploys.map((d) => ({
      id: `deploy-${d.id}`,
      kind: "deploy_failed" as const,
      title: `Deploy failed: ${d.project.name}`,
      detail: d.commitMessage ?? d.branch,
      at: d.createdAt.toISOString(),
      href: `/deploys/${d.project.id}`,
    })),
    ...failedAlerts.map((a) => ({
      id: `alert-${a.id}`,
      kind: "alert_failed" as const,
      title: `Couldn't deliver a ${a.channel.type} alert`,
      detail: a.error ?? "Unknown error",
      at: a.sentAt.toISOString(),
      href: "/settings#alerts",
    })),
  ];
  return items.sort((a, b) => b.at.localeCompare(a.at)).slice(0, 60);
}
