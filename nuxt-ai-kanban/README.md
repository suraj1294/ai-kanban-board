# Flowboard — Nuxt full-stack migration

Nuxt 4 full-stack implementation of the AI Kanban app.

Nuxt/Nitro owns the UI, route middleware, server API routes, PostgreSQL access, and server-side AI calls directly. There is no separate backend or proxy required for this migration path.

## Current scope

Implemented migration stages include:

- HttpOnly-cookie authentication: register, login, session restore, profile update, logout
- App shell with sidebar/topbar navigation
- Board dashboard and board creation
- Board detail with column/task CRUD and drag/drop ordering
- My Tasks, Calendar, and Settings pages
- AI task generation, AI task breakdown, and AI sprint summary with streaming summary UX
- Production hardening pass: custom error page, deployment docs, and keyboard-navigation polish
- Socket.IO realtime board sync and live activity updates

Still deferred by design:

- Global notification bell stream
- Presence/cursor UX polish

See [`MIGRATION_TRACKER.md`](./MIGRATION_TRACKER.md) for the gated roadmap and manual test checklists.

## Requirements

- Node version compatible with Nuxt 4
- PostgreSQL database initialized with `../backend/src/db/schema.sql`
- Environment variables configured for this package

The shared schema remains the source of truth. Do not enable schema auto-migration for this Nuxt app.

## Run locally

```bash
cd nuxt-ai-kanban
npm install
cp .env.example .env
# edit DATABASE_URL, JWT_SECRET, and optionally AI_PROVIDER plus the matching AI provider key
npm run dev
```

Open `http://localhost:3000`.

## Commands

```bash
npm run dev        # local dev server
npm run typecheck  # Nuxt/Vue typecheck
npm run build      # production build
npm run preview    # preview the production build locally
```

## Architecture

```text
Browser ── same-origin /api + HttpOnly cookie ──> Nuxt/Nitro API services ──> PostgreSQL
Browser <──────────────── SSR/pages ───────────── Nuxt
Browser ── Socket.IO websocket ──────────────────> Realtime server on REALTIME_PORT
                                           └──────> Gemini or Z.ai REST API, server-side only
```

The Nuxt production process also starts a small dedicated Socket.IO server for realtime board sync and live activity updates. By default Nuxt listens on `PORT=3000` and realtime listens on `REALTIME_PORT=3001`.

## API routes

Auth:

```text
POST /api/auth/register
POST /api/auth/login
POST /api/auth/logout
GET  /api/auth/me
PATCH /api/auth/profile
```

Boards/tasks/columns:

```text
GET    /api/boards
POST   /api/boards
GET    /api/boards/:boardId
POST   /api/boards/:boardId/tasks
PATCH  /api/boards/:boardId/tasks/:taskId
DELETE /api/boards/:boardId/tasks/:taskId
PATCH  /api/boards/:boardId/tasks/:taskId/move
POST   /api/boards/:boardId/columns
PATCH  /api/boards/:boardId/columns/:columnId
DELETE /api/boards/:boardId/columns/:columnId
GET    /api/tasks/my
GET    /api/tasks/calendar
```

AI:

```text
POST /api/boards/:boardId/ai/generate-tasks
POST /api/boards/:boardId/ai/breakdown
POST /api/boards/:boardId/ai/summary
POST /api/boards/:boardId/ai/summary/stream
```

Response contracts intentionally match the existing Express/Nest/frontend contract where applicable:

- auth success responses return `{ user }`
- board detail returns `{ board, columns, tasks, members, role }`
- task payloads include flat assignee fields: `assignee_name`, `assignee_email`, `assignee_avatar`
- errors return `{ error: string }`
- auth uses an HttpOnly `kanban_token` cookie by default

## Environment

Server runtime variables read by `nuxt.config.ts`:

```env
DATABASE_URL=postgresql://user:password@localhost:5432/ai_kanban
# In production/container runtime, also set NUXT_DATABASE_URL or use docker-compose.nuxt.yml.
NUXT_DATABASE_URL=postgresql://user:password@localhost:5432/ai_kanban
JWT_SECRET=replace-with-a-long-random-secret
JWT_EXPIRES_IN=7d
COOKIE_NAME=kanban_token
COOKIE_SECURE=false
COOKIE_SAME_SITE=lax
COOKIE_DOMAIN=
AI_PROVIDER=gemini
GEMINI_API_KEY=
GEMINI_MODEL=gemini-2.0-flash
ZAI_API_KEY=
ZAI_MODEL=glm-4.5
ZAI_BASE_URL=https://api.z.ai/api/paas/v4
ZAI_THINKING_TYPE=disabled
ZAI_TEMPERATURE=0.6
ZAI_MAX_TOKENS=4096
PG_SSL_CA_PATH=
NODE_EXTRA_CA_CERTS=
REALTIME_PORT=3001
NUXT_PUBLIC_REALTIME_URL=http://localhost:3001
```

Notes:

- `DATABASE_URL` should point at a database initialized with `../backend/src/db/schema.sql`.
- Nuxt runtime config can be overridden with `NUXT_DATABASE_URL` in production/container environments. `docker-compose.nuxt.yml` sets both `DATABASE_URL` and `NUXT_DATABASE_URL` to avoid build-time/runtime config surprises. Auth and cookie settings similarly support both plain env names and `NUXT_*` runtime override names, for example `JWT_SECRET` / `NUXT_JWT_SECRET`.
- Set a strong `JWT_SECRET` in every deployed environment.
- `COOKIE_SECURE` can be omitted in production; the app defaults secure cookies based on `NODE_ENV === "production"` unless explicitly overridden.
- Use `COOKIE_DOMAIN` only when sharing the auth cookie across subdomains.
- `AI_PROVIDER` selects the server-side AI provider. Supported values are `gemini`, `zai`, and `z.ai`; default is `gemini`.
- `GEMINI_API_KEY` and `ZAI_API_KEY` are server-only. Never expose them in public runtime config or client code.
- For Z.ai, `ZAI_BASE_URL` defaults to `https://api.z.ai/api/paas/v4`, `ZAI_MODEL` defaults to `glm-4.5`, `ZAI_THINKING_TYPE` defaults to `disabled`, `ZAI_TEMPERATURE` defaults to `0.6`, and `ZAI_MAX_TOKENS` defaults to `4096`. The sprint summary modal uses provider streaming when calling `/api/boards/:boardId/ai/summary/stream` and renders a chat-style Markdown response progressively.
- In production/container runtime, AI settings can also be overridden with `NUXT_AI_PROVIDER`, `NUXT_GEMINI_API_KEY`, `NUXT_GEMINI_MODEL`, and matching `NUXT_ZAI_*` names. `docker-compose.nuxt.yml` passes both plain and `NUXT_*` names for AI settings.
- `REALTIME_PORT` controls the dedicated Socket.IO server port. Expose this port anywhere realtime sync is expected.
- `NUXT_PUBLIC_REALTIME_URL` is client-visible and should point at the public websocket origin, for example `https://realtime.example.com` or `http://localhost:3001` in local Docker.
- `PG_SSL_CA_PATH` is optional. If it points to an existing CA file, the Nuxt PostgreSQL pool uses that CA with `rejectUnauthorized: true` and strips `sslmode` from the URL, matching the Nest Docker behavior. Without a CA file, production falls back to `{ rejectUnauthorized: false }` for managed Postgres providers that require SSL.

## Production build and deploy

Build the app:

```bash
npm run build
```

Preview locally:

```bash
npm run preview
```

For a Node server deployment, run the generated Nitro server:

```bash
node .output/server/index.mjs
```

The process serves Nuxt on `PORT` and starts realtime on `REALTIME_PORT`.

## Docker

Build the Nuxt web image from the repository root:

```bash
docker build -t ai-kanban-board-nuxt:latest ./nuxt-ai-kanban
```

Run the container directly:

```bash
docker run --rm \
  -p 3000:3000 \
  -p 3001:3001 \
  -e DATABASE_URL="postgresql://user:password@host.docker.internal:5432/ai_kanban" \
  -e NUXT_DATABASE_URL="postgresql://user:password@host.docker.internal:5432/ai_kanban" \
  -e JWT_SECRET="replace-with-a-long-random-secret" \
  -e COOKIE_SECURE=false \
  -e NUXT_PUBLIC_REALTIME_URL="http://localhost:3001" \
  ai-kanban-board-nuxt:latest
```

Or use the dedicated compose file from the repository root:

```bash
docker compose -f docker-compose.nuxt.yml up --build
```

The compose file expects `DATABASE_URL` and `JWT_SECRET` in your shell environment or a root `.env` file. Docker Compose does not automatically read `nuxt-ai-kanban/.env`; either copy the needed values to a root `.env`, export them in your shell, or pass `--env-file nuxt-ai-kanban/.env`. It exposes:

- `3000` — Nuxt web/API server
- `3001` — Socket.IO realtime server

For CA-based Postgres SSL, mount the CA file and set `PG_SSL_CA_PATH`, for example:

```bash
docker run --rm \
  -p 3000:3000 \
  -p 3001:3001 \
  -v "$PWD/ca.pem:/app/certs/ca.pem:ro" \
  -e PG_SSL_CA_PATH="/app/certs/ca.pem" \
  -e NODE_EXTRA_CA_CERTS="/app/certs/ca.pem" \
  -e DATABASE_URL="postgresql://user:password@host:5432/ai_kanban?sslmode=require" \
  -e NUXT_DATABASE_URL="postgresql://user:password@host:5432/ai_kanban?sslmode=require" \
  -e JWT_SECRET="replace-with-a-long-random-secret" \
  ai-kanban-board-nuxt:latest
```

Deployment checklist:

1. Provision PostgreSQL and apply `../backend/src/db/schema.sql`.
2. Configure all required environment variables, especially `DATABASE_URL` and `JWT_SECRET`.
3. Configure `AI_PROVIDER` plus the matching provider API key (`GEMINI_API_KEY` or `ZAI_API_KEY`) only if AI features should be enabled.
4. Run `npm run typecheck` and `npm run build` before release.
5. Serve over HTTPS so secure HttpOnly cookies work correctly.
6. Confirm `/api/auth/me`, `/dashboard`, a board route, and AI routes behave as expected in the deployed environment.
7. Confirm the realtime port/origin is reachable from the browser and `NUXT_PUBLIC_REALTIME_URL` matches that public origin.

## Error handling and accessibility

- App/API errors use a normalized `{ error: string }` shape.
- A custom Nuxt `error.vue` handles 404 and unexpected app errors with dashboard/back/retry actions.
- The authenticated app shell includes a skip link to main content and visible focus styles for keyboard navigation.
