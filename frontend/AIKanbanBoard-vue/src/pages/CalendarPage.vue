<script setup lang="ts">
import { computed, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { CalendarDays, ChevronLeft, ChevronRight } from '@lucide/vue'
import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameMonth,
  isToday,
  startOfMonth,
  startOfWeek,
  subMonths,
} from 'date-fns'
import { useWorkspace } from '@/composables/useWorkspace'
import AppTopbar from '@/components/layout/AppTopbar.vue'
import { PRIORITIES, cn, priorityMeta } from '@/utils/constants'
import type { Task } from '@/types'

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

const { tasks, loading } = useWorkspace()
const cursor = ref(new Date())

const days = computed(() => {
  const gridStart = startOfWeek(startOfMonth(cursor.value), { weekStartsOn: 0 })
  const gridEnd = endOfWeek(endOfMonth(cursor.value), { weekStartsOn: 0 })
  return eachDayOfInterval({ start: gridStart, end: gridEnd })
})

const tasksByDay = computed<Record<string, Task[]>>(() => {
  const map: Record<string, Task[]> = {}

  tasks.value.forEach((task) => {
    if (!task.due_date) return
    const key = format(new Date(task.due_date), 'yyyy-MM-dd')
    ;(map[key] ||= []).push(task)
  })

  return map
})

const monthCount = computed(
  () =>
    tasks.value.filter(
      (task) => task.due_date && isSameMonth(new Date(task.due_date), cursor.value),
    ).length,
)
</script>

<template>
  <AppTopbar subtitle="Tasks by due date">
    <template #title>Calendar</template>
  </AppTopbar>

  <div class="flex-1 overflow-y-auto">
    <div class="mx-auto max-w-[1600px] px-6 py-8 md:px-8">
      <div class="mb-6 flex flex-wrap items-center gap-3">
        <h2 class="font-display text-2xl font-semibold tracking-tight">
          {{ format(cursor, 'MMMM yyyy') }}
        </h2>
        <span class="rounded-full bg-surface-2 px-3 py-1 text-xs font-medium tabular text-muted">
          {{ monthCount }} due
        </span>

        <div class="ml-auto flex items-center gap-2">
          <button
            class="h-9 rounded-full border border-line bg-surface px-4 text-xs font-semibold text-ink shadow-(--shadow-card) transition-all duration-200 hover:shadow-(--shadow-soft)"
            @click="cursor = new Date()"
          >
            Today
          </button>
          <button
            class="grid h-9 w-9 place-items-center rounded-full border border-line bg-surface text-muted shadow-(--shadow-card) transition-all duration-200 hover:text-ink hover:shadow-(--shadow-soft)"
            title="Previous month"
            @click="cursor = subMonths(cursor, 1)"
          >
            <ChevronLeft class="h-4 w-4" />
          </button>
          <button
            class="grid h-9 w-9 place-items-center rounded-full border border-line bg-surface text-muted shadow-(--shadow-card) transition-all duration-200 hover:text-ink hover:shadow-(--shadow-soft)"
            title="Next month"
            @click="cursor = addMonths(cursor, 1)"
          >
            <ChevronRight class="h-4 w-4" />
          </button>
        </div>
      </div>

      <div v-if="loading" class="skeleton h-[640px] rounded-3xl" />

      <div
        v-else
        class="overflow-hidden rounded-3xl border border-line bg-surface shadow-(--shadow-card)"
      >
        <div class="grid grid-cols-7 border-b bg-surface-2/50">
          <div
            v-for="dayName in WEEKDAYS"
            :key="dayName"
            class="px-3 py-2.5 text-center text-[11px] font-semibold uppercase tracking-[0.1em] text-faint"
          >
            <span class="hidden sm:inline">{{ dayName }}</span>
            <span class="sm:hidden">{{ dayName[0] }}</span>
          </div>
        </div>

        <div class="grid grid-cols-7">
          <div
            v-for="day in days"
            :key="format(day, 'yyyy-MM-dd')"
            :class="
              cn(
                'min-h-[116px] border-b border-r p-2 last:border-r-0 [&:nth-child(7n)]:border-r-0',
                !isSameMonth(day, cursor) && 'bg-surface-2/30',
              )
            "
          >
            <div class="mb-1.5 flex justify-end">
              <span
                :class="
                  cn(
                    'grid h-6 w-6 place-items-center rounded-full text-[12px] font-semibold tabular',
                    isToday(day)
                      ? 'bg-brand-500 text-white'
                      : isSameMonth(day, cursor)
                        ? 'text-ink'
                        : 'text-faint',
                  )
                "
              >
                {{ format(day, 'd') }}
              </span>
            </div>

            <div class="space-y-1">
              <RouterLink
                v-for="task in (tasksByDay[format(day, 'yyyy-MM-dd')] || []).slice(0, 3)"
                :key="task.id"
                :to="`/board/${task.board_id}`"
                :title="`${task.title} · ${task.board_title}`"
                class="flex items-center gap-1.5 rounded-md bg-surface-2 px-1.5 py-1 text-[11px] font-medium text-ink transition-colors hover:bg-elevated"
              >
                <span
                  class="h-1.5 w-1.5 shrink-0 rounded-full"
                  :style="{ backgroundColor: priorityMeta(task.priority).color }"
                />
                <span class="truncate">{{ task.title }}</span>
              </RouterLink>

              <p
                v-if="(tasksByDay[format(day, 'yyyy-MM-dd')] || []).length > 3"
                class="px-1.5 text-[10px] font-medium text-faint"
              >
                +{{ (tasksByDay[format(day, 'yyyy-MM-dd')] || []).length - 3 }} more
              </p>
            </div>
          </div>
        </div>
      </div>

      <div class="mt-4 flex flex-wrap items-center gap-4">
        <span class="flex items-center gap-2 text-xs text-muted">
          <CalendarDays class="h-3.5 w-3.5" /> Dot color = priority
        </span>

        <span
          v-for="priority in PRIORITIES"
          :key="priority.value"
          class="flex items-center gap-1.5 text-xs text-muted"
        >
          <span class="h-2 w-2 rounded-full" :style="{ backgroundColor: priority.color }" />
          {{ priority.label }}
        </span>
      </div>
    </div>
  </div>
</template>
