<script setup lang="ts">
import {
  AlertTriangle,
  ArrowUpRight,
  Calendar,
  CalendarClock,
  CheckSquare,
  ListTodo,
  RefreshCw,
  Search,
} from '@lucide/vue'
import { toast } from 'vue-sonner'
import type { MyTask } from '~/types/board'

interface BoardGroup {
  id: string
  title: string
  color?: string | null
  items: MyTask[]
}

definePageMeta({
  middleware: 'auth',
  layout: 'app',
  title: 'My Tasks',
  subtitle: 'Everything assigned to you',
})

useHead({ title: 'My Tasks · Flowboard' })

const myTasks = useMyTasks()
const search = ref('')
const priority = ref('')
const boardId = ref('')

const priorityOptions = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
  { value: 'urgent', label: 'Urgent' },
]

onMounted(() => {
  myTasks.loadOnce().catch((error) => {
    toast.error(error instanceof Error ? error.message : 'Could not load your tasks')
  })
})

const tasks = computed(() => myTasks.tasks.value)
const hasFilters = computed(() => Boolean(search.value || priority.value || boardId.value))

const boardsInPlay = computed(() => {
  const map = new Map<string, { id: string; title: string }>()
  tasks.value.forEach((task) => {
    map.set(task.board_id, {
      id: task.board_id,
      title: task.board_title || 'Untitled board',
    })
  })
  return [...map.values()].sort((a, b) => a.title.localeCompare(b.title))
})

const stats = computed(() => {
  const now = new Date()
  const today = startOfDay(now).getTime()
  const week = today + 7 * 24 * 60 * 60 * 1000
  let overdue = 0
  let dueSoon = 0
  let done = 0

  tasks.value.forEach((task) => {
    if (isDone(task)) {
      done += 1
      return
    }
    if (!task.due_date) return
    const due = startOfDay(new Date(task.due_date)).getTime()
    if (Number.isNaN(due)) return
    if (due < today) overdue += 1
    else if (due <= week) dueSoon += 1
  })

  return {
    total: tasks.value.length,
    overdue,
    dueSoon,
    done,
  }
})

const filteredTasks = computed(() => {
  const q = search.value.trim().toLowerCase()

  return tasks.value.filter((task) => {
    if (priority.value && task.priority !== priority.value) return false
    if (boardId.value && task.board_id !== boardId.value) return false
    if (q) {
      const haystack = `${task.title} ${task.description ?? ''} ${task.board_title} ${task.column_title}`.toLowerCase()
      if (!haystack.includes(q)) return false
    }
    return true
  })
})

const groupedTasks = computed<BoardGroup[]>(() => {
  const map = new Map<string, BoardGroup>()

  filteredTasks.value.forEach((task) => {
    const existing = map.get(task.board_id)
    if (existing) {
      existing.items.push(task)
      return
    }

    map.set(task.board_id, {
      id: task.board_id,
      title: task.board_title || 'Untitled board',
      color: task.board_color,
      items: [task],
    })
  })

  return [...map.values()]
})

function clearFilters() {
  search.value = ''
  priority.value = ''
  boardId.value = ''
}

async function refreshTasks() {
  try {
    await myTasks.refresh()
    toast.success('Tasks refreshed')
  } catch (error) {
    toast.error(error instanceof Error ? error.message : 'Could not load your tasks')
  }
}

function isDone(task: MyTask) {
  return task.column_title.trim().toLowerCase() === 'done'
}

function priorityClass(priorityValue: string) {
  const normalized = priorityValue.toLowerCase()
  if (normalized === 'urgent') return 'text-priority-urgent before:bg-priority-urgent'
  if (normalized === 'high') return 'text-priority-high before:bg-priority-high'
  if (normalized === 'low') return 'text-priority-low before:bg-priority-low'
  return 'text-priority-medium before:bg-priority-medium'
}

function formatDueDate(value?: string | null) {
  if (!value) return null
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return null

  const today = startOfDay(new Date())
  const tomorrow = new Date(today)
  tomorrow.setDate(tomorrow.getDate() + 1)
  const due = startOfDay(date)

  let label = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' }).format(date)
  if (due.getTime() === today.getTime()) label = 'Today'
  if (due.getTime() === tomorrow.getTime()) label = 'Tomorrow'

  return {
    label,
    overdue: due.getTime() < today.getTime(),
  }
}

function startOfDay(date: Date) {
  const value = new Date(date)
  value.setHours(0, 0, 0, 0)
  return value
}
</script>

<template>
  <div class="mx-auto flex w-full max-w-[1600px] flex-col gap-6 px-6 py-8 md:px-8">
    <div v-if="myTasks.error.value" class="rounded-2xl border border-priority-urgent/20 bg-priority-urgent/5 p-5 text-center">
      <p class="text-sm font-medium text-priority-urgent">Couldn't load your tasks</p>
      <p class="mt-1 text-xs text-muted">{{ myTasks.error.value }}</p>
      <button class="mt-3 text-sm font-semibold text-brand-600 hover:text-brand-500" @click="refreshTasks">
        Try again
      </button>
    </div>

    <div class="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
      <div class="rounded-3xl border border-line bg-surface p-5 shadow-(--shadow-card) transition-shadow duration-300 hover:shadow-(--shadow-soft)">
        <div class="mb-6 flex items-center justify-between">
          <span class="text-xs font-medium uppercase tracking-widest text-muted">Assigned to you</span>
          <div class="flex h-10 w-10 items-center justify-center rounded-2xl bg-brand-500/10 text-brand-600">
            <ListTodo class="h-4.5 w-4.5" />
          </div>
        </div>
        <p class="font-display text-4xl font-semibold tracking-tight tabular text-ink">{{ stats.total }}</p>
      </div>

      <div class="rounded-3xl border border-line bg-surface p-5 shadow-(--shadow-card) transition-shadow duration-300 hover:shadow-(--shadow-soft)">
        <div class="mb-6 flex items-center justify-between">
          <span class="text-xs font-medium uppercase tracking-widest text-muted">Overdue</span>
          <div class="flex h-10 w-10 items-center justify-center rounded-2xl bg-priority-urgent/10 text-priority-urgent">
            <AlertTriangle class="h-4.5 w-4.5" />
          </div>
        </div>
        <p class="font-display text-4xl font-semibold tracking-tight tabular text-ink">{{ stats.overdue }}</p>
      </div>

      <div class="rounded-3xl border border-line bg-surface p-5 shadow-(--shadow-card) transition-shadow duration-300 hover:shadow-(--shadow-soft)">
        <div class="mb-6 flex items-center justify-between">
          <span class="text-xs font-medium uppercase tracking-widest text-muted">Due this week</span>
          <div class="flex h-10 w-10 items-center justify-center rounded-2xl bg-priority-high/10 text-priority-high">
            <CalendarClock class="h-4.5 w-4.5" />
          </div>
        </div>
        <p class="font-display text-4xl font-semibold tracking-tight tabular text-ink">{{ stats.dueSoon }}</p>
      </div>

      <div class="rounded-3xl border border-line bg-surface p-5 shadow-(--shadow-card) transition-shadow duration-300 hover:shadow-(--shadow-soft)">
        <div class="mb-6 flex items-center justify-between">
          <span class="text-xs font-medium uppercase tracking-widest text-muted">Completed</span>
          <div class="flex h-10 w-10 items-center justify-center rounded-2xl bg-priority-low/10 text-priority-low">
            <CheckSquare class="h-4.5 w-4.5" />
          </div>
        </div>
        <p class="font-display text-4xl font-semibold tracking-tight tabular text-ink">{{ stats.done }}</p>
      </div>
    </div>

    <div class="flex flex-wrap items-center gap-2.5">
      <div class="relative">
        <Search class="pointer-events-none absolute left-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-faint" />
        <input
          v-model="search"
          placeholder="Search your tasks"
          class="h-9 w-56 rounded-full border border-line bg-surface pl-9 pr-4 text-xs shadow-(--shadow-card) outline-none transition-all duration-200 focus:border-brand-500/50 focus:ring-2 focus:ring-brand-500/15"
        />
      </div>

      <select
        v-model="priority"
        class="h-9 rounded-full border border-line bg-surface px-3 text-xs font-medium text-muted shadow-(--shadow-card) outline-none transition-all duration-200 focus:border-brand-500/50 focus:ring-2 focus:ring-brand-500/15"
      >
        <option value="">All priorities</option>
        <option v-for="option in priorityOptions" :key="option.value" :value="option.value">
          {{ option.label }}
        </option>
      </select>

      <select
        v-model="boardId"
        class="h-9 rounded-full border border-line bg-surface px-3 text-xs font-medium text-muted shadow-(--shadow-card) outline-none transition-all duration-200 focus:border-brand-500/50 focus:ring-2 focus:ring-brand-500/15"
      >
        <option value="">All boards</option>
        <option v-for="board in boardsInPlay" :key="board.id" :value="board.id">
          {{ board.title }}
        </option>
      </select>

      <button
        v-if="hasFilters"
        class="rounded-full px-3 py-1.5 text-xs font-medium text-faint transition-colors hover:bg-surface-2 hover:text-ink"
        @click="clearFilters"
      >
        Clear
      </button>

      <button
        class="ml-auto inline-flex items-center gap-1.5 rounded-full bg-surface-2 px-3 py-1.5 text-xs font-medium text-muted transition-colors hover:bg-surface hover:text-ink"
        :disabled="myTasks.loading.value"
        @click="refreshTasks"
      >
        <RefreshCw :class="['h-3.5 w-3.5', myTasks.loading.value ? 'animate-spin' : '']" />
        {{ filteredTasks.length }} tasks
      </button>
    </div>

    <div v-if="myTasks.loading.value && !myTasks.loaded.value" class="space-y-3">
      <div v-for="i in 6" :key="i" class="skeleton h-18 rounded-2xl" />
    </div>

    <div
      v-else-if="tasks.length === 0"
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
      v-else-if="filteredTasks.length === 0"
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
      <section v-for="group in groupedTasks" :key="group.id">
        <div class="mb-3 flex items-center gap-2">
          <span class="h-2.5 w-2.5 rounded-full" :style="{ backgroundColor: group.color || '#2f8159' }" />
          <h3 class="font-display text-sm font-semibold tracking-tight text-ink">{{ group.title }}</h3>
          <span class="rounded-full bg-surface-2 px-2 py-0.5 text-[11px] font-medium tabular text-muted">
            {{ group.items.length }}
          </span>
        </div>

        <div class="space-y-2.5">
          <NuxtLink
            v-for="task in group.items"
            :key="task.id"
            :to="`/board/${task.board_id}`"
            class="group flex items-center gap-3 rounded-2xl border border-line bg-surface p-4 shadow-(--shadow-card) transition-shadow duration-200 hover:shadow-(--shadow-soft)"
          >
            <span :class="['inline-flex shrink-0 items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide before:h-1.5 before:w-1.5 before:rounded-full', priorityClass(task.priority)]">
              {{ task.priority }}
            </span>

            <div class="min-w-0 flex-1">
              <p :class="['truncate text-sm font-semibold tracking-tight', isDone(task) ? 'text-faint line-through' : 'text-ink']">
                {{ task.title }}
              </p>
              <p class="mt-0.5 truncate text-[11px] text-faint">
                {{ task.column_title }}<span v-if="task.description"> · {{ task.description }}</span>
              </p>
            </div>

            <span
              v-if="formatDueDate(task.due_date)"
              :class="[
                'hidden items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium tabular sm:flex',
                formatDueDate(task.due_date)?.overdue && !isDone(task)
                  ? 'bg-priority-urgent/10 text-priority-urgent'
                  : 'bg-surface-2 text-muted',
              ]"
            >
              <Calendar class="h-3 w-3" /> {{ formatDueDate(task.due_date)?.label }}
            </span>

            <ArrowUpRight class="h-4 w-4 shrink-0 text-faint opacity-0 transition-all duration-200 group-hover:translate-x-0.5 group-hover:text-brand-500 group-hover:opacity-100" />
          </NuxtLink>
        </div>
      </section>
    </div>
  </div>
</template>
