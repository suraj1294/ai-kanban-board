# Migration Plan: React → Vue 3 + TypeScript

## Overview

The current frontend (`frontend/AIKanbanBoard`) is a **React 19 + Vite + JavaScript (JSX)** application with ~35 components, 2 contexts, 2 hooks, 3 utility modules, and 9 pages. The goal is to rebuild it as a **Vue 3 + TypeScript** application in a sibling folder `frontend/AIKanbanBoard-vue`, preserving all features and visual fidelity.

---

## 📁 Target Project Structure

```
frontend/AIKanbanBoard-vue/
├── index.html
├── vite.config.ts
├── tsconfig.json
├── tsconfig.node.json
├── package.json
├── env.d.ts
├── public/
│   └── favicon.svg
└── src/
    ├── main.ts                     # App bootstrap
    ├── App.vue                     # Root component (router + providers)
    ├── index.css                   # Tailwind imports + global styles
    ├── types/
    │   ├── index.ts                # Shared types (Board, Task, Column, User, etc.)
    │   ├── api.ts                  # API response/request types
    │   └── socket.ts               # Socket event payload types
    ├── api/
    │   ├── client.ts               # Axios instance + interceptors (token, 401)
    │   ├── auth.ts                 # Auth endpoints
    │   ├── boards.ts               # Board endpoints
    │   ├── columns.ts              # Column endpoints
    │   ├── tasks.ts                # Task endpoints
    │   └── ai.ts                   # AI endpoints
    ├── composables/                # Equivalent of hooks
    │   ├── useAuth.ts
    │   ├── useBoards.ts
    │   ├── useBoard.ts
    │   ├── useWorkspace.ts
    │   └── useSocket.ts
    ├── stores/                     # Pinia stores (auth, boards)
    │   ├── auth.ts
    │   └── boards.ts
    ├── router/
    │   ├── index.ts                # Vue Router setup
    │   └── guards.ts               # Navigation guards (auth, redirects)
    ├── utils/
    │   ├── cn.ts                   # classNames utility (clsx alternative)
    │   ├── formatters.ts           # date formatting, priority, accents, initials, colors
    │   └── constants.ts            # PRIORITIES, COLUMN_ACCENTS, etc.
    ├── components/
    │   ├── ui/
    │   │   ├── AppButton.vue
    │   │   ├── AppModal.vue
    │   │   ├── AppInput.vue
    │   │   ├── AppTextarea.vue
    │   │   ├── AppSelect.vue
    │   │   ├── AppBadge.vue
    │   │   ├── AppAvatar.vue
    │   │   ├── AppSpinner.vue
    │   │   ├── AppSkeleton.vue
    │   │   ├── ConfirmDialog.vue
    │   │   └── PromptDialog.vue
    │   ├── layout/
    │   │   ├── AppLayout.vue       # Shell: sidebar + topbar + router-view
    │   │   ├── AppSidebar.vue
    │   │   └── AppTopbar.vue
    │   ├── landing/
    │   │   ├── LandingNavbar.vue
    │   │   ├── LandingHero.vue
    │   │   ├── LandingHeroSplit.vue
    │   │   ├── LandingFeatures.vue
    │   │   ├── LandingHowItWorks.vue
    │   │   ├── LandingKanbanDemo.vue
    │   │   ├── LandingAISpotlight.vue
    │   │   ├── LandingFinalCTA.vue
    │   │   ├── LandingFooter.vue
    │   │   ├── LandingDrawIcon.vue
    │   │   └── LandingSectionHeading.vue
    │   ├── auth/
    │   │   └── AuthAside.vue
    │   ├── board/
    │   │   ├── KanbanBoard.vue     # DnD context wrapper
    │   │   ├── BoardColumn.vue
    │   │   ├── TaskCard.vue
    │   │   ├── TaskModal.vue
    │   │   ├── CreateBoardModal.vue
    │   │   ├── MembersModal.vue
    │   │   └── CalendarView.vue    # (from React Calendar page)
    │   ├── ai/
    │   │   ├── AIGenerateModal.vue
    │   │   └── AISummaryModal.vue
    │   ├── ActivityFeed.vue
    │   └── CommandMenu.vue
    ├── pages/
    │   ├── LandingPage.vue
    │   ├── LoginPage.vue
    │   ├── RegisterPage.vue
    │   ├── DashboardPage.vue
    │   ├── BoardPage.vue
    │   ├── MyTasksPage.vue
    │   ├── CalendarPage.vue
    │   ├── TeamPage.vue
    │   ├── SettingsPage.vue
    │   └── NotFoundPage.vue
    └── assets/
        └── (static images)
```

---

## Library Replacements Summary

| React Library | Vue Equivalent |
|---|---|
| React 19, `react-dom` | Vue 3 (`vue`) |
| `react-router-dom` v7 | `vue-router` 4 |
| `react-hot-toast` | `vue-sonner` |
| `framer-motion` | Vue `<Transition>` / `@vueuse/motion` |
| `lucide-react` | `lucide-vue-next` |
| `@dnd-kit/core`, `@dnd-kit/sortable` | `@formkit/drag-and-drop` / `vue-draggable-plus` |
| `axios` (same — works with Vue) | `axios` (unchanged) |
| `socket.io-client` (same) | `socket.io-client` (unchanged) |
| `date-fns` (same) | `date-fns` (unchanged) |
| React Context | Pinia stores + `provide/inject` |
| React hooks (`useState`, `useEffect`, etc.) | Vue Composition API (`ref`, `reactive`, `onMounted`, `watchEffect`, etc.) |
| `@vitejs/plugin-react` | `@vitejs/plugin-vue` |

---

## Key Architectural Differences to Handle

1. **Component syntax**: JSX → Vue SFCs (`<template>`, `<script setup lang="ts">`, `<style scoped>`)
2. **State management**: React Context (`AuthContext`, `BoardsContext`) → Pinia stores (`useAuthStore`, `useBoardsStore`)
3. **Dynamic rendering**: `{condition && <Component/>}` → `v-if`, `{list.map(...)}` → `v-for`
4. **Two-way binding**: Controlled inputs (`value` + `onChange`) → `v-model`
5. **Event handling**: `onClick`, `onChange` attributes → `@click`, `@change`
6. **Teleport/Portal**: `createPortal` → Vue's `<Teleport to="body">`
7. **Provide/inject**: `useLayout()` from React context → Vue's `provide/inject` API
8. **Classnames**: `cn()` utility (clsx) — can keep the same library
9. **Slot/children**: `{children}` prop → `<slot />` / named slots
10. **Lifecycle**: `useEffect` → `onMounted`, `watch`, `watchEffect`, `onUnmounted`

---

## Phase 1 — Scaffold & Foundation

**Estimated: 1-2 days**

| Step | Task | Details |
|------|------|---------|
| 1.1 | **Create project** | `npm create vite@latest AIKanbanBoard-vue -- --template vue-ts` in `frontend/` |
| 1.2 | **Install base dependencies** | `vue`, `vue-router`, `pinia`, `axios`, `socket.io-client`, `date-fns`, `@vueuse/core` |
| 1.3 | **Install UI dependencies** | `lucide-vue-next`, `vue-sonner` (toast), `clsx` (classnames), `tailwindcss @tailwindcss/vite` |
| 1.4 | **Install DnD library** | `@vueuse/gesture` for drag or `@formkit/drag-and-drop` / `vue-draggable-plus` (evaluate which best matches `@dnd-kit` behavior) |
| 1.5 | **Install dev dependencies** | `@types/node`, `typescript`, `eslint`, `@vue/eslint-config-typescript`, `prettier` |
| 1.6 | **Configure Vite** | `vite.config.ts` — add Tailwind plugin, proxy for `/api`, Socket.IO if needed |
| 1.7 | **Configure TypeScript** | `tsconfig.json` — strict mode, path aliases (`@/` → `src/`), `env.d.ts` for `.vue` modules |
| 1.8 | **Setup Tailwind** | `@import "tailwindcss"` in `index.css`, replicate the entire `@theme` block (colors, shadows, radii, fonts) and all utility classes from the React `index.css` |
| 1.9 | **Setup `index.html`** | Copy Google Fonts links, favicon, and `#app` mount point from React version |
| 1.10 | **Create `src/types/index.ts`** | Define all interfaces: `User`, `Board`, `Column`, `Task`, `Priority`, `Member`, `Presence`, etc. |

**Milestone:** Project boots with `npm run dev`, shows a blank page with correct Tailwind theme applied.

---

## Phase 2 — API Layer, Composables & State

**Estimated: 2-3 days**

| Step | Task | Details |
|------|------|---------|
| 2.1 | **API Client** | Port `api.js` → `src/api/client.ts` — Axios instance, token get/set/clear, interceptors for 401 redirect |
| 2.2 | **API modules** | Split into `auth.ts`, `boards.ts`, `columns.ts`, `tasks.ts`, `ai.ts` — each exports typed async functions exactly matching the current API surface |
| 2.3 | **Socket composable** | `src/composables/useSocket.ts` — lazy singleton socket, `connectSocket()`/`disconnectSocket()`, auth via token |
| 2.4 | **Auth store (Pinia)** | `src/stores/auth.ts` — `user`, `loading`, `login()`, `register()`, `logout()` actions, session restore on app init |
| 2.5 | **Boards store (Pinia)** | `src/stores/boards.ts` — `boards[]`, `loading`, `refresh()`, `create()`, `remove()` actions |
| 2.6 | **`useBoard` composable** | `src/composables/useBoard.ts` — full port of the React `useBoard` hook: fetch board + columns + tasks + members, Socket.IO listeners for real-time events (`task:created`, `task:moved`, `column:created`, `presence:join`, etc.), optimistic mutation helpers (`createTask`, `updateTask`, `moveTask`, `deleteTask`, `addColumn`, `renameColumn`, `deleteColumn`) |
| 2.7 | **`useWorkspace` composable** | `src/composables/useWorkspace.ts` — aggregate all boards → flat task list + deduplicated member directory |
| 2.8 | **Utils** | Port `cn()` (clsx), `relativeTime()`, `formatDueDate()`, `initials()`, `colorFromId()`, `columnAccent()`, `priorityMeta()`, `PRIORITIES` constant |

**Milestone:** Stores and composables are tested by importing them in a temporary component — authentication flow (login/register/me/logout) works end-to-end.

---

## Phase 3 — UI Components

**Estimated: 2-3 days**

| Step | Task | Details |
|------|------|---------|
| 3.1 | **`AppButton.vue`** | Props: `variant` (primary/secondary/ghost/danger/outline/soft), `size` (sm/md/lg/icon/iconSm), `loading`. Emits: `click`. Exact styling from React `Button.jsx` |
| 3.2 | **`AppModal.vue`** | Teleported modal with backdrop blur, Escape key, `<Transition>`, slots for title/description/body/footer |
| 3.3 | **`AppInput.vue` / `AppTextarea.vue` / `AppSelect.vue`** | Labeled form controls with the same visual styling (pills for input, rounded-2xl for textarea, focus rings) |
| 3.4 | **`AppAvatar.vue`** | Props: `name`, `src`, `size`, `id` (for deterministic color). Shows initials on a colored circle, or image if `src` provided. Optional `AvatarStack` variant |
| 3.5 | **`AppBadge.vue`** | Priority tags (colored chips for low/medium/high/urgent) |
| 3.6 | **`AppSpinner.vue`** | Full-screen and inline spinner variants. Port `FullScreenSpinner` |
| 3.7 | **`AppSkeleton.vue`** | Skeleton loader with shimmer animation, `ColumnSkeleton` variant |
| 3.8 | **`ConfirmDialog.vue`** | Modal variant — title, description, confirm/cancel buttons, `danger` prop for red confirm |
| 3.9 | **`PromptDialog.vue`** | Modal variant — label + input + submit/cancel, used for "Add column" etc. |

**Milestone:** All UI primitives render correctly in isolation with the Tailwind theme.

---

## Phase 4 — DnD Kanban Board

**Estimated: 2-3 days**

This is the most technically challenging phase. The React app uses `@dnd-kit/core` and `@dnd-kit/sortable`.

| Step | Task | Details |
|------|------|---------|
| 4.1 | **Evaluate & select Vue DnD library** | Choose the best match: `vue-draggable-plus` (wraps SortableJS, mature), `@formkit/drag-and-drop` (first-class Vue support), or `@vueuse/gesture` (lower-level). The ideal choice supports: column as drop zone, sortable task list within column, drag overlay, collision detection |
| 4.2 | **`KanbanBoard.vue`** | DnD context provider. Port `KanbanBoard.jsx` — `onDragStart`/`onDragEnd` handlers, `closestCorners` logic, compute `positionForIndex` for fractional ordering, `DragOverlay` equivalent, filter/search pass-through |
| 4.3 | **`BoardColumn.vue`** | Droppable column. Port `Column.jsx` — accent color dot, inline rename, 3-dot menu (AI generate, rename, delete), task count badge, `SortableContext` wrapper, "Add task" button |
| 4.4 | **`TaskCard.vue`** | Sortable card. Port `TaskCard.jsx` — drag handle, priority tag, title, description (line-clamp), assignee avatar + name, due date indicator (overdue styling), overlay transform |
| 4.5 | **Test cross-column drag** | Ensure tasks can be dragged between columns with fractional position calculation matching backend expectations |

**Milestone:** Full Kanban drag-and-drop works — tasks move between columns, position is persisted via API, Socket.IO syncs changes.

---

## Phase 5 — Layout, Router & Pages

**Estimated: 3-4 days**

| Step | Task | Details |
|------|------|---------|
| 5.1 | **Vue Router setup** | `src/router/index.ts` — exact route table from `App.jsx`: `/`, `/login`, `/register`, `/dashboard`, `/board/:boardId`, `/my-tasks`, `/calendar`, `/team`, `/settings`, `/404`, catch-all redirect |
| 5.2 | **Navigation guards** | `src/router/guards.ts` — `ProtectedRoute` equivalent: check auth store, redirect to `/login` with `from` query. `PublicOnlyRoute`: redirect to `/dashboard` if already logged in |
| 5.3 | **`AppLayout.vue`** | Sidebar + Topbar shell with `<RouterView>`. Port `AppLayout.jsx` — provides `openCreateBoard` via `provide/inject` |
| 5.4 | **`AppSidebar.vue`** | Port `Sidebar.jsx` — board list, navigation links, active state, create board button |
| 5.5 | **`AppTopbar.vue`** | Port `Topbar.jsx` — search, user menu, breadcrumb |
| 5.6 | **Landing page components** | Port all 10 landing components (`Navbar`, `Hero`, `HeroSplit`, `Features`, `HowItWorks`, `KanbanDemo`, `AISpotlight`, `FinalCTA`, `Footer`, `DrawIcon`, `SectionHeading`). Most are pure presentation — straightforward template translation |
| 5.7 | **Auth pages** | `LoginPage.vue`, `RegisterPage.vue` — form with `AuthAside` decorative panel. Port logic from React `Login.jsx` / `Register.jsx` |
| 5.8 | **`DashboardPage.vue`** | Board grid/list, create board modal, loading/empty states |
| 5.9 | **`BoardPage.vue`** | The most complex page. Port `BoardPage.jsx` — search/filter bar, KanbanBoard, all modals (Task, AI Generate, AI Summary, Members, Activity Feed, Create Column), AI breakdown handler |
| 5.10 | **`MyTasksPage.vue`** | Flat task list across all boards (uses `useWorkspace`) |
| 5.11 | **`CalendarPage.vue`** | Calendar view of tasks |
| 5.12 | **`TeamPage.vue`** | Team members view |
| 5.13 | **`SettingsPage.vue`** | User settings form, reduce-motion preference persistence |
| 5.14 | **`NotFoundPage.vue`** | 404 page |

**Milestone:** All routes render correctly, protected routes redirect when unauthenticated, landing page matches pixel-for-pixel.

---

## Phase 6 — AI & Real-time Features

**Estimated: 1-2 days**

| Step | Task | Details |
|------|------|---------|
| 6.1 | **`AIGenerateModal.vue`** | Port from React — prompt input, column selection, generate tasks via `aiApi.generateTasks`, callback to upsert created tasks |
| 6.2 | **`AISummaryModal.vue`** | Port — display AI-generated board summary |
| 6.3 | **`ActivityFeed.vue`** | Side-panel with board activity log, polling or socket-driven |
| 6.4 | **`CommandMenu.vue`** | Cmd+K command palette — port all commands (create board, navigate, toggle theme, etc.) |
| 6.5 | **Socket real-time validation** | Board presence (join/leave/sync), task CRUD events propagate to all connected clients |

**Milestone:** AI generation, summary, activity feed, command menu, and Socket.IO real-time sync all work.

---

## Phase 7 — Polish & Animations

**Estimated: 1-2 days**

| Step | Task | Details |
|------|------|---------|
| 7.1 | **Page transitions** | Vue `<Transition>` for route changes (fade-up, scale) matching framer-motion feel |
| 7.2 | **Modal enter/exit** | Vue `<Transition>` wrapping modals with scale + opacity animation |
| 7.3 | **Hover states & micro-interactions** | Button scale, card lift shadows, menu open/close |
| 7.4 | **Reduce-motion support** | Check `localStorage` + `prefers-reduced-motion` query, set `data-reduce-motion` on `<html>`, apply CSS overrides from `index.css` |
| 7.5 | **Toast notifications** | Replace `react-hot-toast` with `vue-sonner` — same positioning, styling, and auto-dismiss behavior |
| 7.6 | **Empty / loading / error states** | Verify every page has skeleton loaders, empty state copy, and error boundaries |

**Milestone:** Visual parity with the React app — animations, micro-interactions, and accessibility features are preserved.

---

## Phase 8 — Build, Lint & Verify

**Estimated: 1 day**

| Step | Task | Details |
|------|------|---------|
| 8.1 | **TypeScript strict pass** | Fix all type errors — `tsc --noEmit` passes cleanly |
| 8.2 | **ESLint + Prettier** | Configure Vue-specific ESLint rules, format all files |
| 8.3 | **Build test** | `vite build` succeeds with no warnings |
| 8.4 | **Preview test** | `vite preview` loads all pages, verify against backend |
| 8.5 | **Feature parity checklist** | Walk through every route, modal, and interaction to confirm behavior matches the React original |
| 8.6 | **Bundle analysis** | Use `vite build --report` to check bundle size — tree-shake unused imports, code-split routes with `defineAsyncComponent` |

**Milestone:** Production build passes. Application is feature-complete and visually identical to the React version.

---

## Total Estimated Timeline

| Phase | Name | Effort |
|---|---|---|
| 1 | Scaffold & Foundation | 1-2 days |
| 2 | API Layer, Composables & State | 2-3 days |
| 3 | UI Components | 2-3 days |
| 4 | DnD Kanban Board | 2-3 days |
| 5 | Layout, Router & Pages | 3-4 days |
| 6 | AI & Real-time Features | 1-2 days |
| 7 | Polish & Animations | 1-2 days |
| 8 | Build, Lint & Verify | 1 day |
| **Total** | | **13-20 days** |
