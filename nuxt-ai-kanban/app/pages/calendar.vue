<script setup lang="ts">
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
} from '@lucide/vue'
import { toast } from 'vue-sonner'
import type { CalendarTask } from '~/types/board'

interface CalendarDay {
  date: Date
  key: string
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const PRIORITIES = [
  { value: 'low', label: 'Low', color: '#10b981' },
  { value: 'medium', label: 'Medium', color: '#d97706' },
  { value: 'high', label: 'High', color: '#f97316' },
  { value: 'urgent', label: 'Urgent', color: '#e11d48' },
]

definePageMeta({
  middleware: 'auth',
  layout: 'app',
  title: 'Calendar',
  subtitle: 'Tasks by due date',
})

useHead({ title: 'Calendar · Flowboard' })

const calendar = useCalendarTasks()
const cursor = ref(startOfMonth(new Date()))

onMounted(() => {
  calendar.loadOnce().catch((error) => {
    toast.error(error instanceof Error ? error.message : 'Could not load calendar tasks')
  })
})

const tasks = computed(() => calendar.tasks.value)
const days = computed<CalendarDay[]>(() => {
  const gridStart = startOfWeek(startOfMonth(cursor.value))
  const gridEnd = endOfWeek(endOfMonth(cursor.value))
  const result: CalendarDay[] = []
  const day = new Date(gridStart)

  while (day <= gridEnd) {
    result.push({ date: new Date(day), key: dateKey(day) })
    day.setDate(day.getDate() + 1)
  }

  return result
})

const tasksByDay = computed<Record<string, CalendarTask[]>>(() => {
  return tasks.value.reduce<Record<string, CalendarTask[]>>((groups, task) => {
    if (!task.due_date) return groups
    const date = new Date(task.due_date)
    if (Number.isNaN(date.getTime())) return groups
    const key = dateKey(date)
    groups[key] = [...(groups[key] ?? []), task]
    return groups
  }, {})
})

const monthCount = computed(() => {
  return tasks.value.filter((task) => {
    if (!task.due_date) return false
    const due = new Date(task.due_date)
    return !Number.isNaN(due.getTime()) && isSameMonth(due, cursor.value)
  }).length
})

const overdueCount = computed(() => {
  const today = startOfDay(new Date()).getTime()
  return tasks.value.filter((task) => {
    if (!task.due_date || isDone(task)) return false
    const due = startOfDay(new Date(task.due_date)).getTime()
    return !Number.isNaN(due) && due < today
  }).length
})

async function refreshCalendar() {
  try {
    await calendar.refresh()
    toast.success('Calendar refreshed')
  } catch (error) {
    toast.error(error instanceof Error ? error.message : 'Could not load calendar tasks')
  }
}

function previousMonth() {
  cursor.value = addMonths(cursor.value, -1)
}

function nextMonth() {
  cursor.value = addMonths(cursor.value, 1)
}

function goToday() {
  cursor.value = startOfMonth(new Date())
}

function visibleTasks(day: CalendarDay) {
  return tasksByDay.value[day.key] ?? []
}

function hiddenTaskCount(day: CalendarDay) {
  return Math.max(visibleTasks(day).length - 3, 0)
}

function monthLabel(date: Date) {
  return new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric' }).format(date)
}

function dayNumber(date: Date) {
  return new Intl.DateTimeFormat('en-US', { day: 'numeric' }).format(date)
}

function priorityColor(priority: string) {
  return PRIORITIES.find((item) => item.value === priority.toLowerCase())?.color ?? '#d97706'
}

function isDone(task: CalendarTask) {
  return task.column_title.trim().toLowerCase() === 'done'
}

function isSameMonth(a: Date, b: Date) {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth()
}

function isTodayDate(date: Date) {
  return dateKey(date) === dateKey(new Date())
}

function dateKey(date: Date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function startOfDay(date: Date) {
  const value = new Date(date)
  value.setHours(0, 0, 0, 0)
  return value
}

function startOfMonth(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), 1)
}

function endOfMonth(date: Date) {
  return new Date(date.getFullYear(), date.getMonth() + 1, 0)
}

function startOfWeek(date: Date) {
  const value = startOfDay(date)
  value.setDate(value.getDate() - value.getDay())
  return value
}

function endOfWeek(date: Date) {
  const value = startOfDay(date)
  value.setDate(value.getDate() + (6 - value.getDay()))
  return value
}

function addMonths(date: Date, amount: number) {
  return new Date(date.getFullYear(), date.getMonth() + amount, 1)
}
</script>

<template>
  <div class="mx-auto flex w-full max-w-[1600px] flex-col gap-6 px-6 py-8 md:px-8">
    <div v-if="calendar.error.value" class="rounded-2xl border border-priority-urgent/20 bg-priority-urgent/5 p-5 text-center">
      <p class="text-sm font-medium text-priority-urgent">Couldn't load calendar tasks</p>
      <p class="mt-1 text-xs text-muted">{{ calendar.error.value }}</p>
      <button class="mt-3 text-sm font-semibold text-brand-600 hover:text-brand-500" @click="refreshCalendar">
        Try again
      </button>
    </div>

    <div class="flex flex-wrap items-center gap-3">
      <div>
        <h1 class="font-display text-2xl font-semibold tracking-tight text-ink">
          {{ monthLabel(cursor) }}
        </h1>
        <p class="mt-1 text-sm text-muted">
          {{ monthCount }} due this month<span v-if="overdueCount"> · {{ overdueCount }} overdue</span>
        </p>
      </div>

      <div class="ml-auto flex items-center gap-2">
        <button
          class="h-9 rounded-full border border-line bg-surface px-4 text-xs font-semibold text-ink shadow-(--shadow-card) transition-all duration-200 hover:shadow-(--shadow-soft)"
          @click="goToday"
        >
          Today
        </button>
        <button
          class="grid h-9 w-9 place-items-center rounded-full border border-line bg-surface text-muted shadow-(--shadow-card) transition-all duration-200 hover:text-ink hover:shadow-(--shadow-soft)"
          title="Previous month"
          @click="previousMonth"
        >
          <ChevronLeft class="h-4 w-4" />
        </button>
        <button
          class="grid h-9 w-9 place-items-center rounded-full border border-line bg-surface text-muted shadow-(--shadow-card) transition-all duration-200 hover:text-ink hover:shadow-(--shadow-soft)"
          title="Next month"
          @click="nextMonth"
        >
          <ChevronRight class="h-4 w-4" />
        </button>
        <button
          class="inline-flex h-9 items-center gap-1.5 rounded-full border border-line bg-surface px-3 text-xs font-semibold text-muted shadow-(--shadow-card) transition-all duration-200 hover:text-ink hover:shadow-(--shadow-soft)"
          :disabled="calendar.loading.value"
          @click="refreshCalendar"
        >
          <RefreshCw :class="['h-3.5 w-3.5', calendar.loading.value ? 'animate-spin' : '']" />
          Refresh
        </button>
      </div>
    </div>

    <div v-if="calendar.loading.value && !calendar.loaded.value" class="skeleton h-160 rounded-3xl" />

    <div v-else class="overflow-hidden rounded-3xl border border-line bg-surface shadow-(--shadow-card)">
      <div class="grid grid-cols-7 border-b border-line bg-surface-2/50">
        <div
          v-for="dayName in WEEKDAYS"
          :key="dayName"
          class="px-3 py-2.5 text-center text-[11px] font-semibold uppercase tracking-widest text-faint"
        >
          <span class="hidden sm:inline">{{ dayName }}</span>
          <span class="sm:hidden">{{ dayName[0] }}</span>
        </div>
      </div>

      <div class="grid grid-cols-7">
        <div
          v-for="day in days"
          :key="day.key"
          :class="[
            'min-h-29 border-b border-r border-line p-2 last:border-r-0 nth-[7n]:border-r-0',
            !isSameMonth(day.date, cursor) ? 'bg-surface-2/30' : 'bg-surface',
          ]"
        >
          <div class="mb-1.5 flex justify-end">
            <span
              :class="[
                'grid h-6 w-6 place-items-center rounded-full text-[12px] font-semibold tabular',
                isTodayDate(day.date)
                  ? 'bg-brand-500 text-white'
                  : isSameMonth(day.date, cursor)
                    ? 'text-ink'
                    : 'text-faint',
              ]"
            >
              {{ dayNumber(day.date) }}
            </span>
          </div>

          <div class="space-y-1">
            <NuxtLink
              v-for="task in visibleTasks(day).slice(0, 3)"
              :key="task.id"
              :to="`/board/${task.board_id}`"
              :title="`${task.title} · ${task.board_title}`"
              class="flex items-center gap-1.5 rounded-md bg-surface-2 px-1.5 py-1 text-[11px] font-medium text-ink transition-colors hover:bg-elevated"
            >
              <span class="h-1.5 w-1.5 shrink-0 rounded-full" :style="{ backgroundColor: priorityColor(task.priority) }" />
              <span class="truncate">{{ task.title }}</span>
            </NuxtLink>

            <p v-if="hiddenTaskCount(day)" class="px-1.5 text-[10px] font-medium text-faint">
              +{{ hiddenTaskCount(day) }} more
            </p>
          </div>
        </div>
      </div>
    </div>

    <div v-if="calendar.loaded.value && tasks.length === 0" class="card flex flex-col items-center justify-center gap-3 rounded-3xl py-16 text-center">
      <div class="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-50 text-brand-500">
        <CalendarDays class="h-7 w-7" />
      </div>
      <div>
        <h3 class="font-display text-lg font-semibold tracking-tight">No due dates yet</h3>
        <p class="mt-1.5 max-w-sm text-sm leading-relaxed text-muted">
          Tasks with due dates across your boards will show up on this calendar.
        </p>
      </div>
    </div>

    <div class="flex flex-wrap items-center gap-4">
      <span class="flex items-center gap-2 text-xs text-muted">
        <CalendarDays class="h-3.5 w-3.5" /> Dot color = priority
      </span>

      <span v-for="priority in PRIORITIES" :key="priority.value" class="flex items-center gap-1.5 text-xs text-muted">
        <span class="h-2 w-2 rounded-full" :style="{ backgroundColor: priority.color }" />
        {{ priority.label }}
      </span>
    </div>
  </div>
</template>
