<script setup lang="ts">
import { computed, inject } from 'vue'
import { RouterLink } from 'vue-router'
import {
  ArrowUpRight,
  BarChart3,
  CheckSquare,
  Clock,
  Crown,
  FolderKanban,
  LayoutGrid,
  PieChart,
  Plus,
  Share2,
  Sparkles,
  Users,
} from '@lucide/vue'
import { useBoardsStore } from '@/stores/boards'
import { useAuthStore } from '@/stores/auth'
import AppTopbar from '@/components/layout/AppTopbar.vue'
import AppButton from '@/components/ui/AppButton.vue'
import { cn } from '@/utils/constants'
import { relativeTime } from '@/utils/formatters'

const boardsStore = useBoardsStore()
const auth = useAuthStore()
const layout = inject<{ openCreateBoard: () => void }>('layout')!

const stats = computed(() => {
  const totalTasks = boardsStore.boards.reduce((sum, b) => sum + Number(b.task_count || 0), 0)
  const owned = boardsStore.boards.filter((b) => b.is_owner).length
  const shared = boardsStore.boards.filter((b) => !b.is_owner).length
  return { total: boardsStore.boards.length, totalTasks, owned, shared }
})

const topBoards = computed(() =>
  [...boardsStore.boards]
    .sort((a, b) => Number(b.task_count || 0) - Number(a.task_count || 0))
    .slice(0, 7),
)

const avgPerBoard = computed(() =>
  stats.value.total ? Math.round(stats.value.totalTasks / stats.value.total) : 0,
)

const ownedPct = computed(() =>
  stats.value.total ? Math.round((stats.value.owned / stats.value.total) * 100) : 0,
)

const trends = computed(() => {
  const sizes = boardsStore.boards.map((b) => Number(b.task_count || 0))
  return {
    boards: sizes,
    tasks: [...sizes].sort((a, b) => b - a),
    owned: boardsStore.boards.filter((b) => b.is_owner).map((b) => Number(b.task_count || 0)),
    shared: boardsStore.boards.filter((b) => !b.is_owner).map((b) => Number(b.task_count || 0)),
  }
})

const recentBoards = computed(() =>
  [...boardsStore.boards]
    .sort((a, b) => new Date(b.updated_at || 0).getTime() - new Date(a.updated_at || 0).getTime())
    .slice(0, 4),
)

const donut = computed(() => {
  const owned = stats.value.owned
  const shared = stats.value.shared
  const total = owned + shared
  const radius = 56
  const circumference = 2 * Math.PI * radius
  const ownedLen = total ? (owned / total) * circumference : 0
  const sharedLen = total ? (shared / total) * circumference : 0
  return { total, radius, circumference, ownedLen, sharedLen }
})

const activeBoards = computed(() => boardsStore.boards.filter((b) => Number(b.task_count || 0) > 0).length)

const busiestBoard = computed(() =>
  boardsStore.boards.reduce(
    (best, board) =>
      Number(board.task_count || 0) > Number(best?.task_count || 0) ? board : best,
    boardsStore.boards[0],
  ),
)

function sparkbars(data: number[]) {
  const bars = data.slice(-11)
  const max = Math.max(1, ...bars, 1)
  const peak = Math.max(...bars, 0)
  return bars.map((value) => ({
    value,
    height: `${Math.max((value / max) * 100, 14)}%`,
    peak: value === peak,
  }))
}

function barShade(pct: number) {
  if (pct >= 0.8) return '#1d5038'
  if (pct >= 0.5) return '#2f8159'
  if (pct >= 0.25) return '#57a47b'
  return '#8bc4a4'
}
</script>

<template>
  <AppTopbar subtitle="Your boards and shared projects">
    <template #title>Dashboard</template>
  </AppTopbar>

  <div class="flex-1 overflow-y-auto">
    <div class="mx-auto max-w-[1600px] px-6 py-8 md:px-8">
      <div class="mb-8">
        <p class="text-[11px] font-semibold uppercase tracking-[0.14em] text-brand-500">
          Workspace Overview
        </p>
        <h2 class="mt-2 font-display text-[clamp(26px,3vw,34px)] font-semibold leading-tight tracking-tight">
          Welcome back, {{ auth.user?.name?.split(' ')[0] }} 👋
        </h2>
      </div>

      <div class="mb-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        <div class="group relative overflow-hidden rounded-3xl p-5 brand-gradient text-white shadow-(--shadow-brand)">
          <div class="absolute -right-8 -top-10 h-28 w-28 rounded-full bg-white/15 blur-xl" />
          <div class="absolute -bottom-12 -left-6 h-24 w-24 rounded-full bg-white/10 blur-xl" />
          <div class="relative">
            <div class="mb-7 flex items-start justify-between gap-2">
              <span class="text-[15px] font-medium text-white/90">Total boards</span>
              <span class="grid h-9 w-9 shrink-0 place-items-center rounded-2xl bg-white/20 text-white">
                <FolderKanban class="h-[18px] w-[18px]" />
              </span>
            </div>
            <div class="flex items-end justify-between gap-3">
              <div class="min-w-0">
                <p class="font-display text-[40px] font-semibold leading-none tracking-tight tabular">
                  {{ stats.total }}
                </p>
                <p class="mt-3 text-xs text-white/75">Across your workspace</p>
              </div>
              <div class="flex h-10 items-end gap-[3px]" aria-hidden="true">
                <span
                  v-for="(bar, index) in sparkbars(trends.boards)"
                  :key="index"
                  class="w-1.5 rounded-full bg-white/45"
                  :style="{ height: bar.height }"
                />
              </div>
            </div>
          </div>
        </div>

        <div class="group relative overflow-hidden rounded-3xl border border-line bg-surface p-5 text-ink transition-shadow duration-300 hover:shadow-(--shadow-soft)">
          <div class="mb-7 flex items-start justify-between gap-2">
            <span class="text-[15px] font-medium text-ink">Total tasks</span>
            <span class="grid h-9 w-9 shrink-0 place-items-center rounded-2xl bg-brand-50 text-brand-600">
              <CheckSquare class="h-[18px] w-[18px]" />
            </span>
          </div>
          <div class="flex items-end justify-between gap-3">
            <div class="min-w-0">
              <p class="font-display text-[40px] font-semibold leading-none tracking-tight tabular text-ink">
                {{ stats.totalTasks }}
              </p>
              <p class="mt-3 text-xs text-muted">{{ avgPerBoard }} avg per board</p>
            </div>
            <div class="flex h-10 items-end gap-[3px]" aria-hidden="true">
              <span
                v-for="(bar, index) in sparkbars(trends.tasks)"
                :key="index"
                :class="cn('w-1.5 rounded-full', bar.peak ? 'bg-brand-500' : 'bg-brand-300')"
                :style="{ height: bar.height }"
              />
            </div>
          </div>
        </div>

        <div class="group relative overflow-hidden rounded-3xl border border-line bg-surface p-5 text-ink transition-shadow duration-300 hover:shadow-(--shadow-soft)">
          <div class="mb-7 flex items-start justify-between gap-2">
            <span class="text-[15px] font-medium text-ink">Owned by you</span>
            <span class="grid h-9 w-9 shrink-0 place-items-center rounded-2xl bg-brand-50 text-brand-600">
              <Crown class="h-[18px] w-[18px]" />
            </span>
          </div>
          <div class="flex items-end justify-between gap-3">
            <div class="min-w-0">
              <p class="font-display text-[40px] font-semibold leading-none tracking-tight tabular text-ink">
                {{ stats.owned }}
              </p>
              <p class="mt-3 text-xs text-muted">{{ ownedPct }}% of workspace</p>
            </div>
            <div class="flex h-10 items-end gap-[3px]" aria-hidden="true">
              <span
                v-for="(bar, index) in sparkbars(trends.owned)"
                :key="index"
                :class="cn('w-1.5 rounded-full', bar.peak ? 'bg-brand-500' : 'bg-brand-300')"
                :style="{ height: bar.height }"
              />
            </div>
          </div>
        </div>

        <div class="group relative overflow-hidden rounded-3xl border border-line bg-surface p-5 text-ink transition-shadow duration-300 hover:shadow-(--shadow-soft)">
          <div class="mb-7 flex items-start justify-between gap-2">
            <span class="text-[15px] font-medium text-ink">Shared with you</span>
            <span class="grid h-9 w-9 shrink-0 place-items-center rounded-2xl bg-brand-50 text-brand-600">
              <Share2 class="h-[18px] w-[18px]" />
            </span>
          </div>
          <div class="flex items-end justify-between gap-3">
            <div class="min-w-0">
              <p class="font-display text-[40px] font-semibold leading-none tracking-tight tabular text-ink">
                {{ stats.shared }}
              </p>
              <p class="mt-3 text-xs text-muted">From your teammates</p>
            </div>
            <div class="flex h-10 items-end gap-[3px]" aria-hidden="true">
              <span
                v-for="(bar, index) in sparkbars(trends.shared)"
                :key="index"
                :class="cn('w-1.5 rounded-full', bar.peak ? 'bg-brand-500' : 'bg-brand-300')"
                :style="{ height: bar.height }"
              />
            </div>
          </div>
        </div>
      </div>

      <div v-if="boardsStore.error" class="mb-8 rounded-2xl border border-priority-urgent/20 bg-priority-urgent/5 p-6 text-center">
        <p class="text-sm font-medium text-priority-urgent">Failed to load boards</p>
        <p class="mt-1 text-xs text-muted">{{ boardsStore.error }}</p>
        <AppButton size="sm" variant="outline" class="mt-3" @click="boardsStore.refresh()">
          Retry
        </AppButton>
      </div>

      <template v-if="boardsStore.loading">
        <div class="mb-10 space-y-5">
          <div class="grid gap-5 lg:grid-cols-12">
            <div class="skeleton h-[300px] rounded-3xl lg:col-span-8" />
            <div class="skeleton h-[300px] rounded-3xl lg:col-span-4" />
          </div>
        </div>
      </template>

      <template v-else-if="boardsStore.boards.length > 0">
        <div class="mb-10 space-y-5">
          <div class="grid gap-5 lg:grid-cols-12">
            <div class="flex flex-col rounded-3xl border border-line bg-surface p-6 shadow-(--shadow-card) lg:col-span-8">
              <div class="mb-5 flex items-center gap-2.5">
                <span class="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-500">
                  <BarChart3 class="h-4 w-4" />
                </span>
                <div class="min-w-0">
                  <h3 class="font-display text-sm font-semibold tracking-tight">Board analytics</h3>
                  <p class="truncate text-[11px] text-faint">Tasks across your busiest boards</p>
                </div>
              </div>

              <template v-if="topBoards.some((b) => Number(b.task_count || 0) > 0)">
                <div class="mt-2 flex flex-1 flex-col gap-6 lg:flex-row">
                  <div class="flex h-[230px] flex-1 items-end gap-3">
                    <RouterLink
                      v-for="board in topBoards"
                      :key="board.id"
                      :to="`/board/${board.id}`"
                      :title="`${board.title} · ${board.task_count || 0} tasks`"
                      class="group flex h-full flex-1 flex-col items-center justify-end gap-3"
                    >
                      <div class="relative flex w-full max-w-[44px] flex-1 items-end justify-center">
                        <template v-if="Number(board.task_count || 0) > 0">
                          <span class="absolute left-1/2 top-0 z-10 -translate-x-1/2 -translate-y-1 rounded-full bg-ink px-2 py-0.5 text-[10px] font-semibold tabular text-white opacity-0 shadow-(--shadow-soft) transition-opacity duration-200 group-hover:opacity-100">
                            {{ board.task_count }}
                          </span>
                          <div
                            class="w-full rounded-full"
                            :style="{
                              backgroundColor: barShade(Number(board.task_count || 0) / Math.max(1, ...topBoards.map((b) => Number(b.task_count || 0)))),
                              height: `${Math.max((Number(board.task_count || 0) / Math.max(1, ...topBoards.map((b) => Number(b.task_count || 0)))) * 100, 8)}%`,
                            }"
                          />
                        </template>
                        <div v-else class="hatch h-full w-full rounded-full border border-line" />
                      </div>
                      <span
                        class="grid h-7 w-7 shrink-0 place-items-center rounded-lg font-display text-[11px] font-bold"
                        :style="{ backgroundColor: `${board.color || '#2f8159'}22`, color: board.color || '#2f8159' }"
                      >
                        {{ board.title?.[0]?.toUpperCase() || 'B' }}
                      </span>
                    </RouterLink>
                  </div>

                  <div class="shrink-0 lg:w-[300px] lg:border-l lg:border-line lg:pl-6">
                    <p class="mb-3.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-faint">Breakdown</p>
                    <div class="space-y-3">
                      <RouterLink
                        v-for="board in topBoards"
                        :key="board.id"
                        :to="`/board/${board.id}`"
                        class="group flex items-center gap-2.5"
                      >
                        <span class="h-2.5 w-2.5 shrink-0 rounded-full" :style="{ backgroundColor: board.color || '#2f8159' }" />
                        <span class="flex-1 truncate text-[13px] font-medium text-ink transition-colors group-hover:text-brand-600">
                          {{ board.title }}
                        </span>
                        <span class="text-[13px] font-semibold tabular text-ink">
                          {{ board.task_count || 0 }}
                        </span>
                        <span class="w-9 text-right text-[11px] tabular text-faint">
                          {{ stats.totalTasks ? Math.round((Number(board.task_count || 0) / stats.totalTasks) * 100) : 0 }}%
                        </span>
                      </RouterLink>
                    </div>
                  </div>
                </div>
              </template>
              <div v-else class="flex flex-1 flex-col items-center justify-center gap-2 py-8 text-center">
                <BarChart3 class="h-6 w-6 text-faint" />
                <p class="max-w-[15rem] text-xs text-muted">No tasks yet — add some to see the breakdown.</p>
              </div>
            </div>

            <div class="flex flex-col rounded-3xl border border-line bg-surface p-6 shadow-(--shadow-card) lg:col-span-4">
              <div class="mb-5 flex items-center gap-2.5">
                <span class="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-500">
                  <PieChart class="h-4 w-4" />
                </span>
                <div class="min-w-0">
                  <h3 class="font-display text-sm font-semibold tracking-tight">Composition</h3>
                  <p class="truncate text-[11px] text-faint">Owned vs shared</p>
                </div>
              </div>

              <div class="flex items-center gap-5">
                <div class="relative h-[128px] w-[128px] shrink-0">
                  <svg viewBox="0 0 140 140" class="h-full w-full -rotate-90">
                    <circle cx="70" cy="70" :r="donut.radius" fill="none" stroke="var(--color-surface-2)" stroke-width="16" />
                    <circle v-if="stats.owned > 0" cx="70" cy="70" :r="donut.radius" fill="none" stroke="#2f8159" stroke-width="16" :stroke-dasharray="`${donut.ownedLen} ${donut.circumference}`" />
                    <circle v-if="stats.shared > 0" cx="70" cy="70" :r="donut.radius" fill="none" stroke="#8bc4a4" stroke-width="16" :stroke-dasharray="`${donut.sharedLen} ${donut.circumference}`" :stroke-dashoffset="-donut.ownedLen" />
                  </svg>
                  <div class="absolute inset-0 flex flex-col items-center justify-center">
                    <span class="font-display text-3xl font-semibold leading-none tabular">{{ donut.total }}</span>
                    <span class="mt-1 text-[10px] uppercase tracking-[0.1em] text-faint">boards</span>
                  </div>
                </div>
                <div class="flex flex-1 flex-col gap-3">
                  <div class="flex items-center gap-2.5">
                    <span class="h-2.5 w-2.5 shrink-0 rounded-full bg-[#2f8159]" />
                    <span class="text-sm text-muted">Owned</span>
                    <span class="ml-auto text-sm font-semibold tabular text-ink">{{ stats.owned }}</span>
                  </div>
                  <div class="flex items-center gap-2.5">
                    <span class="h-2.5 w-2.5 shrink-0 rounded-full bg-[#8bc4a4]" />
                    <span class="text-sm text-muted">Shared</span>
                    <span class="ml-auto text-sm font-semibold tabular text-ink">{{ stats.shared }}</span>
                  </div>
                </div>
              </div>

              <div class="mt-6 grid flex-1 content-center gap-3.5 border-t pt-5">
                <div class="flex items-center justify-between gap-3">
                  <span class="text-sm text-muted">Total tasks</span>
                  <span class="text-sm font-semibold tabular text-ink">{{ stats.totalTasks }}</span>
                </div>
                <div class="flex items-center justify-between gap-3">
                  <span class="text-sm text-muted">Avg per board</span>
                  <span class="text-sm font-semibold tabular text-ink">{{ avgPerBoard }}</span>
                </div>
                <div class="flex items-center justify-between gap-3">
                  <span class="text-sm text-muted">Active boards</span>
                  <span class="text-sm font-semibold tabular text-ink">{{ activeBoards }} / {{ stats.total }}</span>
                </div>
                <div v-if="busiestBoard && Number(busiestBoard.task_count || 0) > 0" class="flex items-center justify-between gap-3">
                  <span class="text-sm text-muted">Busiest board</span>
                  <span class="flex min-w-0 items-center gap-2">
                    <span class="truncate text-sm font-semibold text-ink">{{ busiestBoard.title }}</span>
                    <span class="shrink-0 rounded-full bg-surface-2 px-2 py-0.5 text-[11px] font-medium tabular text-muted">
                      {{ busiestBoard.task_count }}
                    </span>
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div class="grid gap-5 lg:grid-cols-12">
            <div class="flex flex-col rounded-3xl border border-line bg-surface p-6 shadow-(--shadow-card) lg:col-span-8">
              <div class="mb-5 flex items-center gap-2.5">
                <span class="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-500">
                  <Clock class="h-4 w-4" />
                </span>
                <div class="min-w-0">
                  <h3 class="font-display text-sm font-semibold tracking-tight">Jump back in</h3>
                  <p class="truncate text-[11px] text-faint">Pick up where you left off</p>
                </div>
              </div>
              <div class="flex flex-col gap-0.5">
                <RouterLink
                  v-for="board in recentBoards"
                  :key="board.id"
                  :to="`/board/${board.id}`"
                  class="group -mx-2 flex items-center gap-3 rounded-xl px-2 py-2 transition-colors hover:bg-surface-2"
                >
                  <span
                    class="grid h-8 w-8 shrink-0 place-items-center rounded-xl font-display text-[12px] font-bold"
                    :style="{ backgroundColor: `${board.color || '#2f8159'}22`, color: board.color || '#2f8159' }"
                  >
                    {{ board.title?.[0]?.toUpperCase() || 'B' }}
                  </span>
                  <div class="min-w-0 flex-1">
                    <p class="truncate text-[13px] font-medium text-ink transition-colors group-hover:text-brand-600">
                      {{ board.title }}
                    </p>
                    <p class="text-[11px] text-faint">Updated {{ relativeTime(board.updated_at) }}</p>
                  </div>
                  <span class="hidden items-center gap-1.5 text-[11px] font-medium tabular text-faint sm:flex">
                    <Users class="h-3.5 w-3.5" /> {{ board.member_count ?? 0 }}
                  </span>
                  <span class="shrink-0 rounded-full bg-surface-2 px-2.5 py-1 text-[11px] font-medium tabular text-muted">
                    {{ board.task_count ?? 0 }} tasks
                  </span>
                  <ArrowUpRight class="h-4 w-4 shrink-0 text-faint opacity-0 transition-all duration-200 group-hover:translate-x-0.5 group-hover:text-brand-500 group-hover:opacity-100" />
                </RouterLink>
              </div>
            </div>

            <div class="brand-gradient relative flex flex-col justify-between overflow-hidden rounded-3xl p-6 text-white shadow-(--shadow-brand) lg:col-span-4">
              <div class="absolute -right-10 -top-12 h-32 w-32 rounded-full bg-white/15 blur-2xl" />
              <div class="absolute -bottom-14 -left-8 h-28 w-28 rounded-full bg-white/10 blur-2xl" />
              <div class="relative">
                <span class="grid h-11 w-11 place-items-center rounded-2xl bg-white/20 backdrop-blur">
                  <Sparkles class="h-5 w-5" />
                </span>
                <h3 class="mt-4 font-display text-lg font-semibold tracking-tight">Let AI plan your sprint</h3>
                <p class="mt-1.5 text-sm leading-relaxed text-white/80">
                  Spin up a board and turn a one-line goal into a prioritized backlog in seconds.
                </p>
              </div>
              <button
                class="relative mt-6 inline-flex h-11 items-center justify-center gap-2 rounded-full bg-white px-5 text-sm font-semibold text-brand-700 shadow-(--shadow-card) transition-transform duration-200 active:scale-[0.97]"
                @click="layout?.openCreateBoard()"
              >
                <Plus class="h-4 w-4" /> New board
              </button>
            </div>
          </div>
        </div>
      </template>

      <div class="mb-5 flex items-end justify-between">
        <h3 class="text-[11px] font-semibold uppercase tracking-[0.14em] text-faint">All boards</h3>
        <AppButton size="sm" @click="layout?.openCreateBoard()">
          <Plus class="h-4 w-4" /> New board
        </AppButton>
      </div>

      <div v-if="boardsStore.loading" class="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        <div v-for="i in 6" :key="i" class="skeleton h-[210px] rounded-3xl" />
      </div>
      <div
        v-else-if="!boardsStore.boards.length"
        class="card flex flex-col items-center justify-center gap-4 rounded-3xl py-20 text-center"
      >
        <div class="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-50 text-brand-500">
          <Sparkles class="h-7 w-7" />
        </div>
        <div>
          <h3 class="font-display text-lg font-semibold tracking-tight">Create your first board</h3>
          <p class="mt-1.5 max-w-sm text-sm leading-relaxed text-muted">
            Spin up a board and let AI generate your first set of tasks from a simple goal.
          </p>
        </div>
        <AppButton @click="layout?.openCreateBoard()">
          <Plus class="h-4 w-4" /> New board
        </AppButton>
      </div>
      <div v-else class="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        <RouterLink
          v-for="board in boardsStore.boards"
          :key="board.id"
          :to="`/board/${board.id}`"
          class="group relative block h-full overflow-hidden rounded-3xl border border-line bg-surface p-5 shadow-(--shadow-card) transition-shadow duration-300 hover:shadow-(--shadow-soft)"
        >
          <span class="absolute inset-x-0 top-0 h-1" :style="{ background: board.color || '#2f8159' }" />
          <div class="mb-3.5 flex items-start justify-between">
            <div
              class="flex h-11 w-11 items-center justify-center rounded-2xl"
              :style="{ backgroundColor: `${board.color || '#2f8159'}1f`, color: board.color || '#2f8159' }"
            >
              <LayoutGrid class="h-5 w-5" />
            </div>
            <span class="flex items-center gap-1.5 text-faint transition-all duration-200 group-hover:text-brand-500">
              <span
                v-if="!board.is_owner"
                class="rounded-full bg-surface-2 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-muted"
              >
                Shared
              </span>
              <ArrowUpRight class="h-4 w-4 transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            </span>
          </div>
          <h4 class="font-display text-base font-semibold tracking-tight transition-colors group-hover:text-brand-600">
            {{ board.title }}
          </h4>
          <p class="mt-1.5 min-h-10 line-clamp-2 text-sm leading-relaxed text-muted">
            {{ board.description || 'No description' }}
          </p>
          <div class="mt-4 flex items-center gap-4 border-t pt-3.5 text-xs text-faint">
            <span class="flex items-center gap-1.5 tabular">
              <CheckSquare class="h-3.5 w-3.5" /> {{ board.task_count ?? 0 }} tasks
            </span>
            <span class="flex items-center gap-1.5 tabular">
              <Users class="h-3.5 w-3.5" /> {{ board.member_count ?? 0 }}
            </span>
            <span class="ml-auto">{{ relativeTime(board.updated_at) }}</span>
          </div>
        </RouterLink>
      </div>
    </div>
  </div>
</template>
