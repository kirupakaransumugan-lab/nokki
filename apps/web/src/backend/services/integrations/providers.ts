import "server-only";

/**
 * Minimal clients for hosting provider APIs (PRD: packages/integrations; kept here until the worker exists).
 * Each returns projects and recent deployments in one normalised shape.
 */

export type NormalisedDeploy = {
  externalId: string;
  environment: "production" | "preview";
  status: "queued" | "building" | "ready" | "error" | "canceled";
  branch: string;
  commitSha: string | null;
  commitMessage: string | null;
  url: string | null;
  buildMs: number | null;
  createdAt: Date;
  readyAt: Date | null;
};

export type NormalisedProject = {
  externalId: string;
  name: string;
  productionUrl: string | null;
  deploys: NormalisedDeploy[];
};

export class ProviderAuthError extends Error {}

async function getJson<T>(url: string, token: string): Promise<T> {
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${token}` },
    signal: AbortSignal.timeout(15_000),
    cache: "no-store",
  });
  if (res.status === 401 || res.status === 403) throw new ProviderAuthError("The token was rejected. Check it and try again.");
  if (!res.ok) throw new Error(`Provider API returned HTTP ${res.status}`);
  return res.json() as Promise<T>;
}

const sha = (v: unknown) => (typeof v === "string" && /^[0-9a-f]{40}$/i.test(v) ? v : null);
const short = (v: unknown, max: number) => (typeof v === "string" && v ? v.slice(0, max) : null);

// ---------------------------------------------------------------- Vercel

type VercelProject = { id: string; name: string; targets?: { production?: { alias?: string[] } } };
type VercelDeploy = {
  uid: string;
  url?: string;
  state?: string;
  readyState?: string;
  target?: string | null;
  created: number;
  buildingAt?: number;
  ready?: number;
  meta?: Record<string, string>;
};

const VERCEL_STATE: Record<string, NormalisedDeploy["status"]> = {
  QUEUED: "queued",
  INITIALIZING: "building",
  BUILDING: "building",
  READY: "ready",
  ERROR: "error",
  CANCELED: "canceled",
};

async function fetchVercel(token: string, teamId: string | null): Promise<NormalisedProject[]> {
  const team = teamId ? `&teamId=${encodeURIComponent(teamId)}` : "";
  const { projects } = await getJson<{ projects: VercelProject[] }>(`https://api.vercel.com/v9/projects?limit=20${team}`, token);

  return Promise.all(
    projects.map(async (p) => {
      const { deployments } = await getJson<{ deployments: VercelDeploy[] }>(
        `https://api.vercel.com/v6/deployments?projectId=${p.id}&limit=20${team}`,
        token,
      );
      const alias = p.targets?.production?.alias?.[0];
      return {
        externalId: p.id,
        name: p.name.slice(0, 150),
        productionUrl: alias ? `https://${alias}` : null,
        deploys: deployments.map((d) => {
          const state = d.readyState ?? d.state ?? "QUEUED";
          return {
            externalId: `vercel_${d.uid}`,
            environment: d.target === "production" ? "production" : "preview",
            status: VERCEL_STATE[state] ?? "building",
            branch: short(d.meta?.githubCommitRef, 200) ?? "unknown",
            commitSha: sha(d.meta?.githubCommitSha),
            commitMessage: short(d.meta?.githubCommitMessage, 300),
            url: d.url ? `https://${d.url}` : null,
            buildMs: d.ready && d.buildingAt ? d.ready - d.buildingAt : null,
            createdAt: new Date(d.created),
            readyAt: d.ready ? new Date(d.ready) : null,
          } satisfies NormalisedDeploy;
        }),
      };
    }),
  );
}

// ---------------------------------------------------------------- Netlify

type NetlifySite = { id: string; name: string; ssl_url?: string; url?: string };
type NetlifyDeploy = {
  id: string;
  state: string;
  context?: string;
  branch?: string;
  commit_ref?: string | null;
  title?: string | null;
  deploy_ssl_url?: string;
  deploy_time?: number | null;
  created_at: string;
  published_at?: string | null;
};

const NETLIFY_STATE: Record<string, NormalisedDeploy["status"]> = {
  new: "queued",
  enqueued: "queued",
  building: "building",
  uploading: "building",
  processing: "building",
  ready: "ready",
  error: "error",
  rejected: "canceled",
};

async function fetchNetlify(token: string): Promise<NormalisedProject[]> {
  const sites = await getJson<NetlifySite[]>("https://api.netlify.com/api/v1/sites?per_page=20", token);
  return Promise.all(
    sites.map(async (s) => {
      const deploys = await getJson<NetlifyDeploy[]>(`https://api.netlify.com/api/v1/sites/${s.id}/deploys?per_page=20`, token);
      return {
        externalId: s.id,
        name: s.name.slice(0, 150),
        productionUrl: s.ssl_url ?? s.url ?? null,
        deploys: deploys.map(
          (d) =>
            ({
              externalId: `netlify_${d.id}`,
              environment: d.context === "production" ? "production" : "preview",
              status: NETLIFY_STATE[d.state] ?? "building",
              branch: short(d.branch, 200) ?? "unknown",
              commitSha: sha(d.commit_ref),
              commitMessage: short(d.title, 300),
              url: d.deploy_ssl_url ?? null,
              buildMs: d.deploy_time ? d.deploy_time * 1000 : null,
              createdAt: new Date(d.created_at),
              readyAt: d.published_at ? new Date(d.published_at) : null,
            }) satisfies NormalisedDeploy,
        ),
      };
    }),
  );
}

// ---------------------------------------------------------------- Railway (GraphQL API v2)

type RailwayDeploy = { id: string; status: string; createdAt: string; staticUrl?: string | null; meta?: Record<string, unknown> | null };
type RailwayProject = { id: string; name: string };

const RAILWAY_STATE: Record<string, NormalisedDeploy["status"]> = {
  QUEUED: "queued",
  WAITING: "queued",
  INITIALIZING: "building",
  BUILDING: "building",
  DEPLOYING: "building",
  SUCCESS: "ready",
  SLEEPING: "ready",
  FAILED: "error",
  CRASHED: "error",
  REMOVED: "canceled",
  SKIPPED: "canceled",
};

async function railway<T>(token: string, query: string, variables: Record<string, unknown> = {}): Promise<T> {
  const res = await fetch("https://backboard.railway.com/graphql/v2", {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ query, variables }),
    signal: AbortSignal.timeout(15_000),
    cache: "no-store",
  });
  if (res.status === 401 || res.status === 403) throw new ProviderAuthError("Railway rejected the token. Use an account token.");
  const body = (await res.json().catch(() => ({}))) as { data?: T; errors?: { message: string }[] };
  if (body.errors?.length) {
    const message = body.errors[0]!.message;
    if (/not authorized|unauthorized/i.test(message)) throw new ProviderAuthError("Railway rejected the token. Use an account token.");
    throw new Error(`Railway API: ${message}`);
  }
  if (!res.ok || !body.data) throw new Error(`Railway API returned HTTP ${res.status}`);
  return body.data;
}

async function fetchRailway(token: string): Promise<NormalisedProject[]> {
  const data = await railway<{ projects: { edges: { node: RailwayProject }[] } }>(
    token,
    "query { projects { edges { node { id name } } } }",
  );
  const projects = data.projects.edges.map((e) => e.node).slice(0, 20);

  return Promise.all(
    projects.map(async (p) => {
      const d = await railway<{ deployments: { edges: { node: RailwayDeploy }[] } }>(
        token,
        "query($projectId: String!) { deployments(first: 20, input: { projectId: $projectId }) { edges { node { id status createdAt staticUrl meta } } } }",
        { projectId: p.id },
      );
      const deploys = d.deployments.edges.map((e) => e.node);
      const live = deploys.find((x) => x.status === "SUCCESS" && x.staticUrl);
      return {
        externalId: p.id,
        name: p.name.slice(0, 150),
        productionUrl: live?.staticUrl ? `https://${live.staticUrl}` : null,
        deploys: deploys.map(
          (x) =>
            ({
              externalId: `railway_${x.id}`,
              environment: "production",
              status: RAILWAY_STATE[x.status] ?? "building",
              branch: short(x.meta?.branch, 200) ?? "unknown",
              commitSha: sha(x.meta?.commitHash),
              commitMessage: short(x.meta?.commitMessage, 300),
              url: x.staticUrl ? `https://${x.staticUrl}` : null,
              buildMs: null,
              createdAt: new Date(x.createdAt),
              readyAt: null,
            }) satisfies NormalisedDeploy,
        ),
      };
    }),
  );
}

// ---------------------------------------------------------------- AWS Amplify
// token = "ACCESS_KEY_ID:SECRET_ACCESS_KEY" (stored encrypted), teamId = AWS region.
// Needs only read permissions: amplify:ListApps, amplify:ListBranches, amplify:ListJobs.

const AMPLIFY_STATE: Record<string, NormalisedDeploy["status"]> = {
  PENDING: "queued",
  PROVISIONING: "building",
  RUNNING: "building",
  SUCCEED: "ready",
  FAILED: "error",
  CANCELLING: "canceled",
  CANCELLED: "canceled",
};

const AWS_AUTH_ERRORS = new Set([
  "UnrecognizedClientException",
  "InvalidSignatureException",
  "AccessDeniedException",
  "UnauthorizedException",
  "InvalidClientTokenId",
  "SignatureDoesNotMatch",
]);

export function parseAwsToken(token: string): { accessKeyId: string; secretAccessKey: string } {
  const i = token.indexOf(":");
  if (i < 1) throw new ProviderAuthError("Enter the AWS access key ID and secret access key.");
  return { accessKeyId: token.slice(0, i), secretAccessKey: token.slice(i + 1) };
}

async function fetchAmplify(token: string, region: string | null): Promise<NormalisedProject[]> {
  if (!region) throw new ProviderAuthError("Choose the AWS region your Amplify apps are in.");
  const { AmplifyClient, ListAppsCommand, ListBranchesCommand, ListJobsCommand } = await import("@aws-sdk/client-amplify");
  const amplify = new AmplifyClient({ region, credentials: parseAwsToken(token), maxAttempts: 2 });

  try {
    const { apps = [] } = await amplify.send(new ListAppsCommand({ maxResults: 20 }));
    return await Promise.all(
      apps.map(async (app) => {
        const appId = app.appId!;
        const domain = app.defaultDomain;
        const { branches = [] } = await amplify.send(new ListBranchesCommand({ appId, maxResults: 10 }));
        const prodBranch = app.productionBranch?.branchName;

        const deploys: NormalisedDeploy[] = [];
        for (const branch of branches.slice(0, 5)) {
          const name = branch.branchName!;
          const { jobSummaries = [] } = await amplify.send(new ListJobsCommand({ appId, branchName: name, maxResults: 10 }));
          for (const job of jobSummaries) {
            const start = job.startTime ? new Date(job.startTime) : new Date();
            const end = job.endTime ? new Date(job.endTime) : null;
            deploys.push({
              externalId: `amplify_${appId}_${name}_${job.jobId}`.slice(0, 100),
              environment: branch.stage === "PRODUCTION" || name === prodBranch ? "production" : "preview",
              status: AMPLIFY_STATE[job.status ?? ""] ?? "building",
              branch: name.slice(0, 200),
              commitSha: sha(job.commitId),
              commitMessage: short(job.commitMessage, 300),
              url: domain ? `https://${name}.${domain}` : null,
              buildMs: end ? end.getTime() - start.getTime() : null,
              createdAt: start,
              readyAt: job.status === "SUCCEED" ? end : null,
            });
          }
        }

        return {
          externalId: appId,
          name: (app.name ?? appId).slice(0, 150),
          productionUrl: domain && prodBranch ? `https://${prodBranch}.${domain}` : null,
          deploys,
        };
      }),
    );
  } catch (err) {
    const name = (err as { name?: string }).name ?? "";
    if (AWS_AUTH_ERRORS.has(name)) throw new ProviderAuthError("AWS rejected these keys, or they lack Amplify read permissions.");
    throw err;
  }
}

// ---------------------------------------------------------------- entry point

export async function fetchProviderData(
  provider: "vercel" | "netlify" | "railway" | "github" | "aws_amplify",
  token: string,
  teamId: string | null,
): Promise<NormalisedProject[]> {
  if (provider === "vercel") return fetchVercel(token, teamId);
  if (provider === "netlify") return fetchNetlify(token);
  if (provider === "railway") return fetchRailway(token);
  if (provider === "aws_amplify") return fetchAmplify(token, teamId);
  throw new Error("GitHub is synced by syncGitHub(), not as a deploy provider.");
}
