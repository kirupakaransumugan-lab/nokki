import "server-only";
import { getDb, type Prisma } from "@pingboard/db";
import { ServiceError } from "@/backend/lib/errors/service-error";

const DAY_MS = 86_400_000;

export type DeployFilters = {
  provider: "all" | "vercel" | "netlify" | "railway" | "github" | "aws_amplify";
  status: "all" | "ready" | "building" | "error";
  env: "all" | "production" | "preview";
};

const pick = <T extends string>(allowed: readonly T[], v: unknown, fallback: T): T =>
  typeof v === "string" && (allowed as readonly string[]).includes(v) ? (v as T) : fallback;

export function parseDeployFilters(p: Record<string, string | string[] | undefined>): DeployFilters {
  return {
    provider: pick(["all", "vercel", "netlify", "railway", "aws_amplify"] as const, p.provider, "all"),
    status: pick(["all", "ready", "building", "error"] as const, p.status, "all"),
    env: pick(["all", "production", "preview"] as const, p.env, "all"),
  };
}

const STATUS_GROUP: Record<DeployFilters["status"], Prisma.DeploymentWhereInput> = {
  all: {},
  ready: { status: "ready" },
  building: { status: { in: ["queued", "building"] } },
  error: { status: { in: ["error", "canceled"] } },
};

export type DeployRow = {
  id: string;
  projectId: string;
  project: string;
  provider: "vercel" | "netlify" | "railway" | "github" | "aws_amplify";
  environment: "production" | "preview";
  status: string;
  branch: string;
  commitSha: string | null;
  commitMessage: string | null;
  url: string | null;
  buildMs: number | null;
  createdAt: string;
};

function toRow(d: Prisma.DeploymentGetPayload<{ include: { project: { include: { integration: true } } } }>): DeployRow {
  return {
    id: d.id,
    projectId: d.projectId,
    project: d.project.name,
    provider: d.project.integration.provider,
    environment: d.environment,
    status: d.status,
    branch: d.branch,
    commitSha: d.commitSha,
    commitMessage: d.commitMessage,
    url: d.url,
    buildMs: d.buildMs,
    createdAt: d.createdAt.toISOString(),
  };
}

function summarise(rows: { status: string; buildMs: number | null }[]) {
  const finished = rows.filter((r) => r.status === "ready" || r.status === "error");
  const ok = finished.filter((r) => r.status === "ready").length;
  const builds = rows.flatMap((r) => (r.buildMs ? [r.buildMs] : []));
  return {
    count: rows.length,
    successPct: finished.length ? Math.round((ok / finished.length) * 1000) / 10 : null,
    avgBuildMs: builds.length ? Math.round(builds.reduce((a, b) => a + b, 0) / builds.length) : null,
  };
}

export async function listDeployments(userId: string, f: DeployFilters) {
  const db = getDb();
  const where: Prisma.DeploymentWhereInput = {
    project: { integration: { userId, ...(f.provider !== "all" ? { provider: f.provider } : {}) } },
    ...(f.env !== "all" ? { environment: f.env } : {}),
    ...STATUS_GROUP[f.status],
  };
  const since = new Date(Date.now() - 30 * DAY_MS);

  const [rows, last30, integrationCount, projects] = await Promise.all([
    db.deployment.findMany({ where, orderBy: { createdAt: "desc" }, take: 100, include: { project: { include: { integration: true } } } }),
    db.deployment.findMany({ where: { ...where, createdAt: { gte: since } }, select: { status: true, buildMs: true } }),
    db.integration.count({ where: { userId } }),
    db.deployProject.findMany({
      where: { integration: { userId } },
      orderBy: { name: "asc" },
      include: { integration: { select: { provider: true } }, _count: { select: { deployments: true } } },
    }),
  ]);

  return {
    connected: integrationCount > 0,
    stats: summarise(last30),
    deployments: rows.map(toRow),
    projects: projects.map((p) => ({ id: p.id, name: p.name, provider: p.integration.provider, deployments: p._count.deployments, productionUrl: p.productionUrl })),
  };
}

export async function getDeployProject(userId: string, projectId: string) {
  const db = getDb();
  const project = await db.deployProject.findFirst({
    where: { id: projectId, integration: { userId } },
    include: {
      integration: { select: { provider: true } },
      monitors: { select: { id: true, name: true, status: true } },
      repository: { select: { fullName: true, htmlUrl: true } },
    },
  });
  if (!project) throw new ServiceError(404, "Deploy project not found.");

  const rows = await db.deployment.findMany({
    where: { projectId },
    orderBy: { createdAt: "desc" },
    take: 100,
    include: { project: { include: { integration: true } } },
  });

  // Deploys per day for the last 30 days, split into success / failed.
  const days = Array.from({ length: 30 }, (_, i) => new Date(Date.now() - (29 - i) * DAY_MS).toISOString().slice(0, 10));
  const history = days.map((day) => {
    const ofDay = rows.filter((r) => r.createdAt.toISOString().slice(0, 10) === day);
    return {
      label: day.slice(5),
      ok: ofDay.filter((r) => r.status === "ready").length,
      failed: ofDay.filter((r) => r.status === "error" || r.status === "canceled").length,
    };
  });

  return {
    project: {
      id: project.id,
      name: project.name,
      provider: project.integration.provider,
      productionUrl: project.productionUrl,
      repository: project.repository,
      monitors: project.monitors,
    },
    stats: summarise(rows),
    history,
    deployments: rows.map(toRow),
    failures: rows.filter((r) => r.status === "error").slice(0, 10).map(toRow),
  };
}
