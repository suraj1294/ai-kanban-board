# AGENTS.md — AI Kanban Board

Workspace for an AI-powered Kanban board (PERN + Socket.IO + Google Gemini). It is a
multi-package repo: two backends (Express original + NestJS migration), two frontends
(React + Vue), and a generated knowledge graph. Each package has its own
`package.json` and is run independently — there is **no root-level package manager config**.

> Graphify tooling note: see `CLAUDE.md` and `graphify-out/`. Prefer
> `graphify query "<q>"` / `graphify path` / `graphify explain` over raw grep for
> codebase questions when `graphify-out/graph.json` exists, and run
> `graphify update .` after edits.

## Repository layout

| Path | What it is |
|---|---|
| `backend/` | Original Express + Socket.IO API (`index.js` entry, `src/{routes,controllers,services,middleware,socket,realtime,db,utils,config}`). Plain JS, `commonjs`. **Treat as the source of truth / compatibility reference.** |
| `backend-nest/` | NestJS 11 + TypeORM rewrite. Must preserve the Express frontend contract. Phases 0–8 done; Phase 9 (tests) not started. |
| `frontend/AIKanbanBoard/` | React 19 + Vite + Tailwind 4 + dnd-kit client. Active frontend. |
| `frontend/AIKanbanBoard-vue/` | Vue 3 + Pinia + vue-router + Tailwind 4 client (parallel rewrite). |
| `graphify-out/` | Generated knowledge graph + `GRAPH_REPORT.md`. Regenerated artifact — do not hand-edit. |
| `backend/src/db/schema.sql` | Canonical PostgreSQL schema (6 tables: `users`, `boards`, `board_members`, `columns`, `tasks`, `activities`). Shared by both backends. |
| `backend-nest/MIGRATION_PLAN.md` / `MIGRATION_PLAN_STATUS.md` | Compatibility contract + phase status for the NestJS rewrite. |

## Commands (run inside each package dir)

### `backend/` (Express, port 5050)
```bash
npm install
npm run dev          # node --watch index.js
npm start            # node index.js
npm run db:init      # apply src/db/schema.sql
npm run db:seed      # seed via src/db/seed.js
```

### `backend-nest/` (NestJS, port 5051)
```bash
npm install
npm run start:dev    # nest start --watch
npm run start:prod   # node dist/main
npm run build        # nest build  — typecheck/build gate, must pass clean
npm run lint         # eslint --fix on src,test
npm run format       # prettier --write
npm test             # jest (unit, *.spec.ts)
npm run test:e2e     # jest --config ./test/jest-e2e.json
npm run db:init      # applies backend/src/db/schema.sql (reads the Express schema)
npm run db:seed      # ts-node port of seed.js
npm run db:clear     # --force clear
```

### `frontend/AIKanbanBoard/` (React)
```bash
npm install
npm run dev          # vite
npm run build        # vite build
npm run lint         # eslint .
npm run preview      # vite preview
```

### `frontend/AIKanbanBoard-vue/` (Vue)
```bash
npm install
npm run dev
npm run build        # run-p type-check build-only
npm run type-check   # vue-tsc --build
npm run preview
```
Requires Node `^22.18.0 || >=24.12.0` (declared in `engines`).

## Environment

All backends read from their own `.env`. Copy `.env.example` in the frontend dirs.
Shared var names across both backends: `PORT`, `DATABASE_URL` (Neon, `?sslmode=require`),
`JWT_SECRET`, `JWT_EXPIRES_IN`, `CLIENT_URL`, `GEMINI_API_KEY`, `GEMINI_MODEL`
(default `gemini-2.0-flash`). Default dev ports: Express `5050`, NestJS `5051`
(macOS AirPlay occupies 5000). Frontend points at backend via `VITE_API_URL` /
`VITE_SOCKET_URL`.

## Non-negotiable compatibility rules (NestJS ↔ Express)

When editing `backend-nest/`, preserve the existing frontend/socket contract or update
the frontend in the same change. Full detail is in `MIGRATION_PLAN.md`; the key points:

- **Routes:** global prefix `/api` (`app.setGlobalPrefix('api')`); keep all paths.
- **Errors:** always `{ error: string }`. Login failure → uniform `Invalid email or password`.
  Duplicate email → `409`.
- **Response envelopes:** `GET /api/auth/me` → `{ user }`;
  `GET /api/boards/:boardId` → `{ board, columns, tasks, members, role }`.
- **Task payloads** must include flat assignee fields: `assignee_name`,
  `assignee_email`, `assignee_avatar`.
- **User search** (`GET /api/users/search?q=`) returns `{ users: [] }` (not a
  validation error) when `q.length < 2`; max 10 results via `ILIKE`.
- **Board creation** must be transactional: insert board → owner row in
  `board_members` (role `owner`) → 4 default columns `Todo` / `In Progress` /
  `Review` / `Done`.
- **Positions** are `double precision`; append uses `MAX(position) + 1000` per column.
- **Socket events** (names must match exactly): `task:created/updated/moved/deleted`,
  `column:created/updated/deleted`, `board:updated/deleted`, `activity:new`,
  `presence:sync/join/leave/cursor`. Auth via `handshake.auth.token` (JWT). Board room
  naming is `board:<boardId>`.
- **AI error mapping:** Gemini 429 → 429; 400/401/403 → 503; malformed AI output → 502.
- **Schema:** `board_members.role` and `tasks.priority` are `TEXT`, **not** Postgres enums.
  `board_members` has a composite PK `(board_id, user_id)`. Keep `synchronize: false`.
- Both backends run against the **same schema**; do not let TypeORM auto-migrate it.

## Conventions

- **Express backend:** CommonJS (`require`), snake_case DB columns mapped to camelCase
  in JS, raw SQL via `pg`.
- **NestJS backend:** TypeScript strict. Module-per-feature under `src/<feature>/`;
  shared code in `src/common/{decorators,filters,guards,interfaces}` and entities in
  `src/database/entities/`. Services use raw SQL (query builder / `DataSource`) to stay
  byte-for-byte compatible with Express. Global `ValidationPipe` + `AllExceptionsFilter`
  (`{ error }` shape, maps `23505 → 409`).
- **Both frontends:** Tailwind v4 via `@tailwindcss/vite`, `axios` + `socket.io-client`,
  `date-fns`. React uses dnd-kit/framer-motion/lucide-react; Vue uses
  vue-draggable-plus/motion-v/@lucide/vue + Pinia.
- Realtime: all board mutations broadcast through `RealtimeService.emitToBoard()` and
  log activity via `RealtimeService.logActivity()` — do not emit directly from controllers.

## Read before touching sensitive areas

- Any `backend-nest/` contract change → `backend-nest/MIGRATION_PLAN.md` and
  `MIGRATION_PLAN_STATUS.md`, and compare against the Express reference in `backend/src`.
- Schema changes → start in `backend/src/db/schema.sql` (the shared source), then update
  TypeORM entities in both backends to match exactly.
- AI prompts/JSON extraction → `backend/src/services/aiService.js` (reference) and
  `backend-nest/src/ai/`.

## Known gotchas

- No root `package.json`/workspaces — `npm install` per package.
- `.env` files for `backend/`, `backend-nest/`, and the frontends exist in-repo (not just
  `.example`); be careful not to commit real secrets when editing them.
- The NestJS README is the unmodified Nest scaffold README — ignore it as a project doc;
  use `MIGRATION_PLAN*.md` instead.
- `graphify-out/` is regenerated; never hand-edit its contents.
