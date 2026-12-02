import "server-only";
import { getDb } from "@pingboard/db";
import { decryptSecret } from "@/backend/lib/crypto/secrets";
import { sendToChannel } from "./senders";

/**
 * Sends "down" / "up" alerts for an incident to every enabled channel of the monitor's owner,
 * and logs each attempt in alert_events (PRD F-07). Never throws: alerts must not break checks.
 */
export async function notifyIncident(incidentId: string, kind: "down" | "up"): Promise<void> {
  try {
    const db = getDb();
    const incident = await db.incident.findUnique({
      where: { id: incidentId },
      include: { monitor: { select: { name: true, url: true, userId: true } } },
    });
    if (!incident) return;

    const channels = await db.alertChannel.findMany({ where: { userId: incident.monitor.userId, isEnabled: true } });
    if (channels.length === 0) return;

    const appUrl = process.env.AUTH_URL ?? "http://localhost:3000";
    const minutes = incident.resolvedAt
      ? Math.max(1, Math.round((incident.resolvedAt.getTime() - incident.startedAt.getTime()) / 60_000))
      : null;
    const msg =
      kind === "down"
        ? { title: `🔴 ${incident.monitor.name} is down`, body: `${incident.monitor.url}\nCause: ${incident.cause}`, ok: false }
        : { title: `🟢 ${incident.monitor.name} is back up`, body: `${incident.monitor.url}\nDown for about ${minutes} min.`, ok: true };

    await Promise.all(
      channels.map(async (channel) => {
        let result: { success: boolean; error?: string };
        try {
          result = await sendToChannel(channel.type, decryptSecret(channel.targetEnc), {
            ...msg,
            url: `${appUrl}/incidents/${incident.id}`,
          });
        } catch (err) {
          result = { success: false, error: err instanceof Error ? err.message : "Could not decrypt channel" };
        }
        await db.alertEvent.create({
          data: { incidentId, channelId: channel.id, kind, success: result.success, error: result.error?.slice(0, 255) ?? null },
        });
      }),
    );
  } catch (err) {
    console.error("[alerts] notify failed:", err instanceof Error ? err.message : err);
  }
}
