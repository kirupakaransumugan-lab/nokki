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
│  │     │  └─ api/...        REST + SSE (/api/events) + webhooks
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
2. Set `MYSQL_ROOT_PASSWORD` in your local environment, then run `pnpm db:up`
3. `pnpm dev`

The full list of required environment variables will be documented here as each module is built.
