# AGENT.MD - AI Kanban Board

Workspace for an AI-powered Kanban board (PERN + Socket.IO + Google Gemini). It is a
multi-package repo: two backends (Express original + NestJS migration), two frontends
(React + Vue), and a generated knowledge graph. Each package has its own
`package.json` and is run independently - there is no root-level package manager config.

> Graphify tooling note: see `CLAUDE.md` and `graphify-out/`. Prefer
> `graphify query "<q>"` / `graphify path` / `graphify explain` over raw grep for
> codebase questions when `graphify-out/graph.json` exists, and run
> `graphify update .` after edits.

## Repository Layout

| Path | What it is |
|---|---|
| `backend/` | Original Express + Socket.IO API (`index.js` entry, `src/{routes,controllers,services,middleware,socket,realtime,db,utils,config}`). Plain JS, `commonjs`. Treat as the source of truth / compatibility reference. |
| `backend-nest/` | NestJS 11 + TypeORM rewrite. Must preserve the Express frontend contract. Phases 0-8 done; Phase 9 (tests) not started. |
| `frontend/AIKanbanBoard/` | React 19 + Vite + Tailwind 4 + dnd-kit client. Active frontend. |
| `frontend/AIKanbanBoard-vue/` | Vue 3 + Pinia + vue-router + Tailwind 4 client (parallel rewrite). |
| `graphify-out/` | Generated knowledge graph + `GRAPH_REPORT.md`. Regenerated artifact - do not hand-edit. |
| `backend/src/db/schema.sql` | Canonical PostgreSQL schema (6 tables: `users`, `boards`, `board_members`, `columns`, `tasks`, `activities`). Shared by both backends. |

## Commands

Run commands inside each package directory.

### `backend/` (Express, port 5050)

```bash
npm install
npm run dev
npm start
npm run db:init
npm run db:seed
```

### `backend-nest/` (NestJS, port 5051)

```bash
npm install
npm run start:dev
npm run start:prod
npm run build
npm run lint
npm run format
npm test
npm run test:e2e
npm run db:init
npm run db:seed
npm run db:clear
```

### `frontend/AIKanbanBoard/` (React)

```bash
npm install
npm run dev
npm run build
npm run lint
npm run preview
```

### `frontend/AIKanbanBoard-vue/` (Vue)

```bash
npm install
npm run dev
npm run build
npm run type-check
npm run preview
```

Requires Node `^22.18.0 || >=24.12.0` (declared in `engines`).

## Environment

All backends read from their own `.env`. Copy `.env.example` in the frontend dirs.
Shared var names across both backends: `PORT`, `DATABASE_URL` (Neon, `?sslmode=require`),
`JWT_SECRET`, `JWT_EXPIRES_IN`, `CLIENT_URL`, `GEMINI_API_KEY`, `GEMINI_MODEL`
(default `gemini-2.0-flash`). Default dev ports: Express `5050`, NestJS `5051`.
Frontend points at backend via `VITE_API_URL` / `VITE_SOCKET_URL`.

## Compatibility Rules

When editing `backend-nest/`, preserve the existing frontend/socket contract or update
the frontend in the same change.

- Routes: global prefix `/api` (`app.setGlobalPrefix('api')`); keep all paths.
- Errors: always `{ error: string }`. Login failure uses `Invalid email or password`.
  Duplicate email returns `409`.
- Response envelopes: `GET /api/auth/me` returns `{ user }`;
  `GET /api/boards/:boardId` returns `{ board, columns, tasks, members, role }`.
- Task payloads must include flat assignee fields: `assignee_name`,
  `assignee_email`, `assignee_avatar`.
- User search (`GET /api/users/search?q=`) returns `{ users: [] }` when `q.length < 2`;
  max 10 results via `ILIKE`.
- Board creation must be transactional: insert board, owner row in `board_members`
  (role `owner`), then 4 default columns: `Todo`, `In Progress`, `Review`, `Done`.
- Positions are `double precision`; append uses `MAX(position) + 1000` per column.
- Socket events must match exactly: `task:created/updated/moved/deleted`,
  `column:created/updated/deleted`, `board:updated/deleted`, `activity:new`,
  `presence:sync/join/leave/cursor`. Auth via `handshake.auth.token` (JWT). Board room
  naming is `board:<boardId>`.
- AI error mapping: Gemini 429 -> 429; 400/401/403 -> 503; malformed AI output -> 502.
- Schema: `board_members.role` and `tasks.priority` are `TEXT`, not Postgres enums.
  `board_members` has a composite PK `(board_id, user_id)`. Keep `synchronize: false`.
- Both backends run against the same schema; do not let TypeORM auto-migrate it.

## Conventions

- Express backend: CommonJS (`require`), snake_case DB columns mapped to camelCase in JS,
  raw SQL via `pg`.
- NestJS backend: TypeScript strict. Module-per-feature under `src/<feature>/`; shared
  code in `src/common/{decorators,filters,guards,interfaces}` and entities in
  `src/database/entities/`. Services use raw SQL (query builder / `DataSource`) to stay
  compatible with Express. Global `ValidationPipe` + `AllExceptionsFilter`
  (`{ error }` shape, maps `23505 -> 409`).
- Both frontends: Tailwind v4 via `@tailwindcss/vite`, `axios` + `socket.io-client`,
  `date-fns`. React uses dnd-kit/framer-motion/lucide-react; Vue uses
  vue-draggable-plus/motion-v/@lucide/vue + Pinia.
- Realtime: all board mutations broadcast through `RealtimeService.emitToBoard()` and
  log activity via `RealtimeService.logActivity()`; do not emit directly from controllers.

## Sensitive Areas

- Any `backend-nest/` contract change: compare against the Express reference in
  `backend/src`.
- Schema changes: start in `backend/src/db/schema.sql`, then update TypeORM entities in
  both backends to match exactly.
- AI prompts/JSON extraction: use `backend/src/services/aiService.js` as the reference and
  update `backend-nest/src/ai/` consistently.

## Known Gotchas

- No root `package.json`/workspaces - `npm install` per package.
- `.env` files for `backend/`, `backend-nest/`, and the frontends exist in-repo; be
  careful not to commit real secrets when editing them.
- The NestJS README is the unmodified Nest scaffold README - ignore it as a project doc.
- `graphify-out/` is regenerated; never hand-edit its contents.
