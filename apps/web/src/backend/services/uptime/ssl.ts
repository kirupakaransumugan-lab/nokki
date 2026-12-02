import "server-only";
import { lookup } from "node:dns/promises";
import tls from "node:tls";
import { getDb } from "@pingboard/db";
import { decryptSecret } from "@/backend/lib/crypto/secrets";
import { isPrivateIP } from "@/backend/lib/net/public-target";
import { sendToChannel } from "@/backend/services/alerts/senders";

const DAY_MS = 86_400_000;
const WARN_AT_DAYS = [14, 3]; // PRD F-13

/**
 * Reads a site's TLS certificate expiry. Connects to the resolved *public* IP (SSRF-safe),
 * sending the hostname as SNI so the right certificate is returned.
 */
export async function readCertificateExpiry(url: string): Promise<Date | null> {
  const { hostname, port, protocol } = new URL(url);
  if (protocol !== "https:") return null;
  const addresses = await lookup(hostname, { all: true });
  const target = addresses.find((a) => !isPrivateIP(a.address));
  if (!target || addresses.some((a) => isPrivateIP(a.address))) return null;

  return new Promise((resolve) => {
    const socket = tls.connect({
      host: target.address,
      port: Number(port) || 443,
      servername: hostname,
      rejectUnauthorized: false, // we only read the expiry date, even for invalid certificates
      timeout: 10_000,
    });
    const done = (value: Date | null) => {
      socket.destroy();
      resolve(value);
    };
    socket.once("secureConnect", () => {
      const cert = socket.getPeerCertificate();
      done(cert?.valid_to ? new Date(cert.valid_to) : null);
    });
    socket.once("timeout", () => done(null));
    socket.once("error", () => done(null));
  });
}

/** ssl.check (daily): store expiry for every https monitor and warn the owner at 14 and 3 days. */
export async function runSslChecks(): Promise<void> {
  const db = getDb();
  const monitors = await db.monitor.findMany({
    where: { url: { startsWith: "https://" }, status: { not: "paused" } },
    select: { id: true, name: true, url: true, userId: true },
  });

  for (const m of monitors) {
    const expires = await readCertificateExpiry(m.url).catch(() => null);
    if (!expires) continue;
    await db.monitor.update({ where: { id: m.id }, data: { sslExpiresAt: expires } });

    const daysLeft = Math.floor((expires.getTime() - Date.now()) / DAY_MS);
    if (!WARN_AT_DAYS.includes(daysLeft) && daysLeft >= 0) continue;

    const channels = await db.alertChannel.findMany({ where: { userId: m.userId, isEnabled: true } });
    const title = daysLeft < 0 ? `🔴 SSL certificate expired: ${m.name}` : `🟡 SSL certificate for ${m.name} expires in ${daysLeft} days`;
    for (const c of channels) {
      try {
        await sendToChannel(c.type, decryptSecret(c.targetEnc), { title, body: `${m.url}\nExpires ${expires.toUTCString()}`, ok: false });
      } catch {
        // a broken channel must not stop the other warnings
      }
    }
  }
}
