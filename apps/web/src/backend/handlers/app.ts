import "server-only";
import { createTask, deleteTask, listTasks, reorderTasks, updateTask } from "@/backend/services/tasks/tasks";
import { createStatusPage, deleteStatusPage, listStatusPages, updateStatusPage } from "@/backend/services/status-pages/status-pages";
import {
  connectIntegration,
  createChannel,
  deleteAccount,
  deleteChannel,
  disconnectIntegration,
  exportUserData,
  getSettings,
  setChannelEnabled,
  syncIntegrationNow,
  testChannel,
  updateProfile,
} from "@/backend/services/settings/settings";
import { listRepos, parseRepoQuery, setRepoPinned, syncRepos } from "@/backend/services/repos/repos";
import { authed } from "./wrap";

// ---- tasks: /api/tasks, /api/tasks/:id
export const tasksGet = authed("tasks:list", ({ userId, request }) => {
  const f = new URL(request.url).searchParams.get("filter");
  return listTasks(userId, f === "done" || f === "all" ? f : "open");
});
export const tasksPost = authed("tasks:create", async ({ userId, body }) => ({ task: await createTask(userId, await body()) }), 201);
export const taskPatch = authed("tasks:update", async ({ userId, params, body }) => updateTask(userId, params.id ?? "", await body()));
export const taskDelete = authed("tasks:delete", ({ userId, params }) => deleteTask(userId, params.id ?? ""));
export const tasksReorder = authed("tasks:reorder", async ({ userId, body }) => reorderTasks(userId, await body()));

// ---- status pages: /api/status-pages, /api/status-pages/:id
export const statusPagesGet = authed("status-pages:list", ({ userId }) => listStatusPages(userId).then((pages) => ({ pages })));
export const statusPagesPost = authed(
  "status-pages:create",
  async ({ userId, body }) => ({ page: await createStatusPage(userId, await body()) }),
  201,
);
export const statusPagePatch = authed("status-pages:update", async ({ userId, params, body }) =>
  updateStatusPage(userId, params.id ?? "", await body()),
);
export const statusPageDelete = authed("status-pages:delete", ({ userId, params }) => deleteStatusPage(userId, params.id ?? ""));

// ---- alert channels: /api/alert-channels, /api/alert-channels/:id, /api/alert-channels/:id/test
export const channelsGet = authed("channels:list", ({ userId }) => getSettings(userId).then((s) => ({ channels: s.channels })));
export const channelsPost = authed("channels:create", async ({ userId, body }) => ({ channel: await createChannel(userId, await body()) }), 201);
export const channelPatch = authed("channels:update", async ({ userId, params, body }) => setChannelEnabled(userId, params.id ?? "", await body()));
export const channelDelete = authed("channels:delete", ({ userId, params }) => deleteChannel(userId, params.id ?? ""));
export const channelTest = authed("channels:test", ({ userId, params }) => testChannel(userId, params.id ?? ""));

// ---- integrations: /api/integrations, /api/integrations/:id, /api/integrations/:id/sync
export const integrationsGet = authed("integrations:list", ({ userId }) => getSettings(userId).then((s) => ({ integrations: s.integrations })));
export const integrationsPost = authed(
  "integrations:connect",
  async ({ userId, body }) => ({ integration: await connectIntegration(userId, await body()) }),
  201,
);
export const integrationDelete = authed("integrations:delete", ({ userId, params }) => disconnectIntegration(userId, params.id ?? ""));
export const integrationSync = authed("integrations:sync", ({ userId, params }) => syncIntegrationNow(userId, params.id ?? ""));

// ---- account: /api/account (PATCH profile, DELETE account), /api/account/export
export const accountPatch = authed("account:update", async ({ userId, body }) => updateProfile(userId, await body()));
export const accountDelete = authed("account:delete", async ({ userId, body }) => deleteAccount(userId, await body()));
export const accountExport = authed("account:export", async ({ userId }) => {
  const data = await exportUserData(userId);
  return new Response(JSON.stringify(data, null, 2), {
    headers: {
      "Content-Type": "application/json",
      "Content-Disposition": `attachment; filename="pingboard-export-${new Date().toISOString().slice(0, 10)}.json"`,
    },
  });
});

// ---- repos: /api/repos, /api/repos/:id (pin), /api/repos/sync
export const reposGet = authed("repos:list", ({ userId, request }) =>
  listRepos(userId, parseRepoQuery(Object.fromEntries(new URL(request.url).searchParams))),
);
export const repoPatch = authed("repos:update", async ({ userId, params, body }) => setRepoPinned(userId, params.id ?? "", await body()));
export const reposSync = authed("repos:sync", ({ userId }) => syncRepos(userId));
