import "server-only";
import { getBadgeData } from "@/backend/services/status-pages/status-pages";

const COLORS: Record<string, string> = { up: "#2ea44f", degraded: "#dbab09", down: "#d73a49" };

function escapeXml(s: string) {
  return s.replace(/[<>&"']/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;", "'": "&apos;" })[c] ?? c);
}

/** Shields-style SVG: "uptime | 99.95%" (PRD F-12). Approximate text widths keep it dependency-free. */
function renderBadge(label: string, value: string, color: string) {
  const w = (t: string) => Math.round(t.length * 6.6 + 12);
  const lw = w(label);
  const vw = w(value);
  const total = lw + vw;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${total}" height="20" role="img" aria-label="${escapeXml(`${label}: ${value}`)}">
<linearGradient id="s" x2="0" y2="100%"><stop offset="0" stop-color="#bbb" stop-opacity=".1"/><stop offset="1" stop-opacity=".1"/></linearGradient>
<clipPath id="r"><rect width="${total}" height="20" rx="3" fill="#fff"/></clipPath>
<g clip-path="url(#r)"><rect width="${lw}" height="20" fill="#555"/><rect x="${lw}" width="${vw}" height="20" fill="${color}"/><rect width="${total}" height="20" fill="url(#s)"/></g>
<g fill="#fff" text-anchor="middle" font-family="Verdana,Geneva,DejaVu Sans,sans-serif" font-size="11">
<text x="${lw / 2}" y="14">${escapeXml(label)}</text><text x="${lw + vw / 2}" y="14">${escapeXml(value)}</text></g></svg>`;
}

/** GET /badge/:monitorId.svg (public) */
export async function GET(_request: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  const id = file.replace(/\.svg$/, "");
  const data = /^[a-z0-9]{20,30}$/.test(id) ? await getBadgeData(id) : null;

  const svg = data
    ? renderBadge("uptime", data.uptime === null ? "pending" : `${data.uptime}%`, COLORS[data.status] ?? "#9f9f9f")
    : renderBadge("uptime", "unknown", "#9f9f9f");

  return new Response(svg, {
    status: data ? 200 : 404,
    headers: { "Content-Type": "image/svg+xml; charset=utf-8", "Cache-Control": "public, max-age=300" },
  });
}
