# PingBoard

One dashboard for your repos, deploys, uptime and tasks.

## Repository layout

```
pingboard/
├─ apps/
│  ├─ web/            Next.js 15 app: UI, API routes, Auth.js, webhooks (Vercel)
│  │  └─ src/
│  │     ├─ app/              ROUTES ONLY (thin): pages + API route handlers
│  │     │  ├─ (marketing)/   /            landing page
│  │     │  ├─ (auth)/login   /login
│  │     │  ├─ (app)/...      dashboard, repos, deploys, uptime, incidents,
│  │     │  │                 tasks, status-pages, settings, onboarding
│  │     │  ├─ s/[slug]       public status page
│  │     │  ├─ badge/[monitorId]  README uptime badge (SVG route handler)
│  │     │  └─ api/...        REST + SSE (/api/events) + webhooks (/api/webhooks/{provider}/{integrationId})
│  │     ├─ frontend/         browser-side code
│  │     │  ├─ views/         one folder per page; the real page UI lives here
│  │     │  ├─ components/    feature components (dashboard, uptime, tasks...)
│  │     │  ├─ hooks/         TanStack Query hooks
│  │     │  ├─ lib/api-client typed fetch wrappers for /api/*
│  │     │  ├─ providers/     QueryClient, session, theme providers
│  │     │  └─ styles/        globals.css
│  │     └─ backend/          server-only code (never imported by frontend/)
│  │        ├─ auth/          Auth.js config, session helpers
│  │        ├─ services/      business logic per module
│  │        ├─ repositories/  Prisma queries (always filtered by user_id)
│  │        ├─ validators/    Zod schemas for API input
│  │        ├─ webhooks/      signature verification + handlers
│  │        ├─ middleware/    rate limiting, auth guards
│  │        └─ lib/           crypto (AES-256-GCM), queue, sse, errors
│  ├─ worker/         BullMQ worker (Railway): uptime checks, syncs, alerts,
│  │                  rollups, backups. One folder per queue in src/jobs/
│  └─ desktop/        Tauri 2 app: tray status, native notifications
├─ packages/
│  ├─ db/             Prisma schema, client, migrations, seed
│  ├─ integrations/   GitHub, Vercel, Netlify, Railway API clients
│  ├─ ui/             Shared React components, charts, design tokens
│  └─ config/         ESLint, TypeScript, Tailwind presets
├─ .github/workflows/ CI (lint, typecheck, test) + desktop release
├─ docs/              PRD, architecture notes
├─ docker-compose.yml MySQL 8 + Valkey for local dev
└─ turbo.json
```

## Local setup

1. `pnpm install`
2. Set `MYSQL_ROOT_PASSWORD` in your local environment, then run `pnpm db:up` (MySQL + Valkey)
3. Apply migrations: `pnpm --filter @pingboard/db db:deploy`
4. `pnpm dev`

The full list of required environment variables will be documented here as each module is built.

### Background jobs: built-in scheduler or worker

By default the web app runs uptime checks, syncs, rollups, SSL checks and backups itself (in-process).
For production, run them in the worker instead, so they keep going when the web app sleeps or restarts:

1. Run Valkey/Redis and start the worker: `pnpm worker` (local dev reuses `apps/web/.env.local`)
2. On the **web app**, set `PINGBOARD_SCHEDULER=off` so jobs don't run twice

| Variable | Where | Purpose |
|---|---|---|
| `REDIS_URL` | worker | Valkey/Redis for BullMQ, e.g. `redis://127.0.0.1:6379` (the default) or `rediss://…` |
| `BULLMQ_PREFIX` | worker | Optional key prefix (default `pingboard`) |
| `PINGBOARD_SCHEDULER` | web | `off` when the worker runs the jobs (default `on`) |

### Webhooks (instant updates)

Settings → Integrations shows a webhook URL (and, for GitHub and Netlify, a secret) per connected integration.
Each secret is derived from `TOKEN_ENCRYPTION_KEY` and the integration id, so nothing extra is stored or configured.
A webhook only triggers a re-sync through the provider's API, so a forged call can't inject data.
Signed-in pages update by themselves within ~5 s through `/api/events` (Server-Sent Events).

### Tests

- Unit: `pnpm test` (web + worker, no database needed)
- End-to-end: start the app, then `pnpm test:e2e` (first time: `pnpm --filter @pingboard/web exec playwright install chromium`).
  Set `E2E_BASE_URL` for a deployed app, and `E2E_EMAIL` / `E2E_PASSWORD` (a test account) to run the signed-in tests.
