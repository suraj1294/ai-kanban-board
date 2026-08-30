<script setup lang="ts">
import { computed, ref } from 'vue'
import { RouterLink } from 'vue-router'
import {
  AlertTriangle,
  ArrowUpRight,
  Calendar,
  CalendarClock,
  CheckSquare,
  ListTodo,
} from '@lucide/vue'
import { format, isPast, isToday, isTomorrow } from 'date-fns'
import { useWorkspace } from '@/composables/useWorkspace'
import { useAuthStore } from '@/stores/auth'
import AppTopbar from '@/components/layout/AppTopbar.vue'
import AppBadge from '@/components/ui/AppBadge.vue'
import { FilterSelect } from '@/components/ui/AppInput.vue'
import { PRIORITIES, cn } from '@/utils/constants'
import type { Task } from '@/types'

const auth = useAuthStore()
const { tasks, loading } = useWorkspace()

const priority = ref('')
const boardId = ref('')
const search = ref('')
const now = Date.now()

const isDone = (task: Task) => (task.status || '').toLowerCase() === 'done'

function formatDueDate(date?: string | null) {
  if (!date) return null
  const due = new Date(date)
  if (isToday(due)) return { label: 'Today', overdue: false }
  if (isTomorrow(due)) return { label: 'Tomorrow', overdue: false }
  return { label: format(due, 'MMM d'), overdue: isPast(due) }
}

const mine = computed(() =>
  tasks.value.filter((task) => task.assignee_id && task.assignee_id === auth.user?.id),
)

const boardsInPlay = computed(() => {
  const map = new Map<string, { id: string; title: string }>()
  mine.value.forEach((task) => {
    if (!task.board_id) return
    map.set(task.board_id, {
      id: task.board_id,
      title: task.board_title || 'Untitled board',
    })
  })
  return [...map.values()]
})

const stats = computed(() => {
  let overdue = 0
  let dueSoon = 0
  const week = now + 7 * 24 * 60 * 60 * 1000

  mine.value.forEach((task) => {
    if (isDone(task) || !task.due_date) return
    const due = new Date(task.due_date).getTime()
    if (due < now) overdue += 1
    else if (due <= week) dueSoon += 1
  })

  return {
    total: mine.value.length,
    overdue,
    dueSoon,
    done: mine.value.filter(isDone).length,
  }
})

const filtered = computed(() => {
  const q = search.value.trim().toLowerCase()

  return mine.value.filter((task) => {
    if (priority.value && task.priority !== priority.value) return false
    if (boardId.value && task.board_id !== boardId.value) return false
    if (
      q &&
      !task.title.toLowerCase().includes(q) &&
      !(task.description || '').toLowerCase().includes(q)
    ) {
      return false
    }
    return true
  })
})

const grouped = computed(() => {
  const map = new Map<string, { id: string; title: string; color?: string; items: Task[] }>()

  filtered.value.forEach((task) => {
    const id = task.board_id || 'unknown'
    const existing = map.get(id)
    if (existing) {
      existing.items.push(task)
      return
    }

    map.set(id, {
      id,
      title: task.board_title || 'Untitled board',
      color: task.board_color || undefined,
      items: [task],
    })
  })

  return [...map.values()]
})

const hasFilters = computed(() => !!(priority.value || boardId.value || search.value))

function clearFilters() {
  priority.value = ''
  boardId.value = ''
  search.value = ''
}
</script>

<template>
  <AppTopbar subtitle="Everything assigned to you">
    <template #title>My Tasks</template>
  </AppTopbar>

  <div class="flex-1 overflow-y-auto">
    <div class="mx-auto max-w-[1600px] px-6 py-8 md:px-8">
      <div class="mb-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        <div class="rounded-3xl border border-line bg-surface p-5 shadow-(--shadow-card) transition-shadow duration-300 hover:shadow-(--shadow-soft)">
          <div class="mb-6 flex items-center justify-between">
            <span class="text-xs font-medium uppercase tracking-[0.1em] text-muted">Assigned to you</span>
            <div class="flex h-10 w-10 items-center justify-center rounded-2xl" style="background-color: #2f81591a; color: #2f8159;">
              <ListTodo class="h-[18px] w-[18px]" />
            </div>
          </div>
          <p class="font-display text-4xl font-semibold tracking-tight tabular text-ink">{{ stats.total }}</p>
        </div>

        <div class="rounded-3xl border border-line bg-surface p-5 shadow-(--shadow-card) transition-shadow duration-300 hover:shadow-(--shadow-soft)">
          <div class="mb-6 flex items-center justify-between">
            <span class="text-xs font-medium uppercase tracking-[0.1em] text-muted">Overdue</span>
            <div class="flex h-10 w-10 items-center justify-center rounded-2xl" style="background-color: #e11d481a; color: #e11d48;">
              <AlertTriangle class="h-[18px] w-[18px]" />
            </div>
          </div>
          <p class="font-display text-4xl font-semibold tracking-tight tabular text-ink">{{ stats.overdue }}</p>
        </div>

        <div class="rounded-3xl border border-line bg-surface p-5 shadow-(--shadow-card) transition-shadow duration-300 hover:shadow-(--shadow-soft)">
          <div class="mb-6 flex items-center justify-between">
            <span class="text-xs font-medium uppercase tracking-[0.1em] text-muted">Due this week</span>
            <div class="flex h-10 w-10 items-center justify-center rounded-2xl" style="background-color: #d977061a; color: #d97706;">
              <CalendarClock class="h-[18px] w-[18px]" />
            </div>
          </div>
          <p class="font-display text-4xl font-semibold tracking-tight tabular text-ink">{{ stats.dueSoon }}</p>
        </div>

        <div class="rounded-3xl border border-line bg-surface p-5 shadow-(--shadow-card) transition-shadow duration-300 hover:shadow-(--shadow-soft)">
          <div class="mb-6 flex items-center justify-between">
            <span class="text-xs font-medium uppercase tracking-[0.1em] text-muted">Completed</span>
            <div class="flex h-10 w-10 items-center justify-center rounded-2xl" style="background-color: #10b9811a; color: #10b981;">
              <CheckSquare class="h-[18px] w-[18px]" />
            </div>
          </div>
          <p class="font-display text-4xl font-semibold tracking-tight tabular text-ink">{{ stats.done }}</p>
        </div>
      </div>

      <div class="mb-6 flex flex-wrap items-center gap-2.5">
        <input
          v-model="search"
          placeholder="Search your tasks"
          class="h-9 w-56 rounded-full border border-line bg-surface px-4 text-xs shadow-(--shadow-card) outline-none transition-all duration-200 focus:border-brand-500/50 focus:ring-2 focus:ring-brand-500/15"
        />

        <FilterSelect v-model="priority">
          <option value="">All priorities</option>
          <option v-for="p in PRIORITIES" :key="p.value" :value="p.value">{{ p.label }}</option>
        </FilterSelect>

        <FilterSelect v-model="boardId">
          <option value="">All boards</option>
          <option v-for="board in boardsInPlay" :key="board.id" :value="board.id">{{ board.title }}</option>
        </FilterSelect>

        <button
          v-if="hasFilters"
          class="rounded-full px-3 py-1.5 text-xs font-medium text-faint transition-colors hover:bg-surface-2 hover:text-ink"
          @click="clearFilters"
        >
          Clear
        </button>

        <span class="ml-auto rounded-full bg-surface-2 px-3 py-1 text-xs font-medium tabular text-muted">
          {{ filtered.length }} tasks
        </span>
      </div>

      <div v-if="loading" class="space-y-3">
        <div v-for="i in 6" :key="i" class="skeleton h-16 rounded-2xl" />
      </div>

      <div
        v-else-if="mine.length === 0"
        class="card flex flex-col items-center justify-center gap-3 rounded-3xl py-20 text-center"
      >
        <div class="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-50 text-brand-500">
          <CheckSquare class="h-7 w-7" />
        </div>
        <div>
          <h3 class="font-display text-lg font-semibold tracking-tight">No tasks assigned to you</h3>
          <p class="mt-1.5 max-w-sm text-sm leading-relaxed text-muted">
            Tasks you’re assigned across all your boards will show up here.
          </p>
        </div>
      </div>

      <div
        v-else-if="filtered.length === 0"
        class="card flex flex-col items-center justify-center gap-3 rounded-3xl py-20 text-center"
      >
        <div class="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-50 text-brand-500">
          <CheckSquare class="h-7 w-7" />
        </div>
        <div>
          <h3 class="font-display text-lg font-semibold tracking-tight">No matching tasks</h3>
          <p class="mt-1.5 max-w-sm text-sm leading-relaxed text-muted">Try clearing your filters.</p>
        </div>
      </div>

      <div v-else class="space-y-8">
        <div v-for="group in grouped" :key="group.id">
          <div class="mb-3 flex items-center gap-2">
            <span class="h-2.5 w-2.5 rounded-full" :style="{ backgroundColor: group.color || '#2f8159' }" />
            <h3 class="font-display text-sm font-semibold tracking-tight">{{ group.title }}</h3>
            <span class="rounded-full bg-surface-2 px-2 py-0.5 text-[11px] font-medium tabular text-muted">
              {{ group.items.length }}
            </span>
          </div>

          <div class="space-y-2.5">
            <RouterLink
              v-for="task in group.items"
              :key="task.id"
              :to="`/board/${task.board_id}`"
              class="group flex items-center gap-3 rounded-2xl border border-line bg-surface p-4 shadow-(--shadow-card) transition-shadow duration-200 hover:shadow-(--shadow-soft)"
            >
              <AppBadge :priority="task.priority" class="shrink-0" />

              <div class="min-w-0 flex-1">
                <p
                  :class="
                    cn(
                      'truncate text-sm font-semibold tracking-tight',
                      isDone(task) ? 'text-faint line-through' : 'text-ink',
                    )
                  "
                >
                  {{ task.title }}
                </p>
                <p v-if="task.status" class="mt-0.5 text-[11px] text-faint">{{ task.status }}</p>
              </div>

              <span
                v-if="formatDueDate(task.due_date)"
                :class="
                  cn(
                    'hidden items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium tabular sm:flex',
                    formatDueDate(task.due_date)?.overdue && !isDone(task)
                      ? 'bg-priority-urgent/10 text-priority-urgent'
                      : 'bg-surface-2 text-muted',
                  )
                "
              >
                <Calendar class="h-3 w-3" /> {{ formatDueDate(task.due_date)?.label }}
              </span>

              <ArrowUpRight class="h-4 w-4 shrink-0 text-faint opacity-0 transition-all duration-200 group-hover:translate-x-0.5 group-hover:text-brand-500 group-hover:opacity-100" />
            </RouterLink>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
