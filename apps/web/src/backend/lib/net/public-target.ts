import "server-only";
import { lookup } from "node:dns/promises";
import net from "node:net";

/** Thrown when a URL must not be fetched by the server (SSRF protection). */
export class UnsafeTargetError extends Error {}

function isPrivateIPv4(ip: string): boolean {
  const [a = 0, b = 0] = ip.split(".").map(Number);
  return (
    a === 0 || // "this" network
    a === 10 || // private
    a === 127 || // loopback
    (a === 100 && b >= 64 && b <= 127) || // carrier-grade NAT
    (a === 169 && b === 254) || // link-local, incl. cloud metadata 169.254.169.254
    (a === 172 && b >= 16 && b <= 31) || // private
    (a === 192 && b === 168) || // private
    a >= 224 // multicast + reserved
  );
}

export function isPrivateIP(ip: string): boolean {
  if (net.isIPv4(ip)) return isPrivateIPv4(ip);
  const v6 = ip.toLowerCase();
  if (v6.startsWith("::ffff:") && net.isIPv4(v6.slice(7))) return isPrivateIPv4(v6.slice(7));
  return (
    v6 === "::" ||
    v6 === "::1" ||
    v6.startsWith("fc") ||
    v6.startsWith("fd") || // unique local
    /^fe[89ab]/.test(v6) || // link-local
    v6.startsWith("ff") // multicast
  );
}

/**
 * Validates that a URL is http(s) and that its host resolves only to public addresses.
 * Call it before every request, including each redirect hop.
 * (Limitation: DNS could change between this check and the request; acceptable for uptime checks.)
 */
export async function assertPublicHttpUrl(raw: string): Promise<URL> {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new UnsafeTargetError("That isn't a valid URL.");
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new UnsafeTargetError("Only http:// and https:// URLs can be monitored.");
  }
  if (url.username || url.password) {
    throw new UnsafeTargetError("URLs containing a username or password aren't allowed.");
  }

  const host = url.hostname.replace(/^\[|\]$/g, "");
  const addresses = net.isIP(host) ? [host] : (await lookup(host, { all: true })).map((a) => a.address);
  if (addresses.length === 0 || addresses.some(isPrivateIP)) {
    throw new UnsafeTargetError("This URL points to a private or local network address, which can't be monitored.");
  }
  return url;
}
