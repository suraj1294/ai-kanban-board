<script setup lang="ts">
import { Calendar } from '@lucide/vue'
import type { Task } from '@/types'
import AppAvatar from '@/components/ui/AppAvatar.vue'
import AppBadge from '@/components/ui/AppBadge.vue'
import { cn } from '@/utils/constants'
import { formatDueDate } from '@/utils/formatters'

defineProps<{
  task: Task
  overlay?: boolean
}>()

const emit = defineEmits<{
  click: [task: Task]
}>()
</script>

<template>
  <div
    :class="
      cn(
        'group cursor-grab rounded-2xl border border-line bg-surface p-4 active:cursor-grabbing',
        'shadow-(--shadow-card) transition-shadow duration-200',
        'hover:shadow-(--shadow-soft)',
        overlay && 'rotate-2 cursor-grabbing shadow-(--shadow-lift)',
      )
    "
    @click="emit('click', task)"
  >
    <AppBadge :priority="task.priority" />

    <p class="mt-2.5 text-[15px] font-semibold leading-snug tracking-tight text-ink">
      {{ task.title }}
    </p>

    <p
      v-if="task.description"
      class="mt-1.5 line-clamp-2 text-[13px] leading-relaxed text-muted"
    >
      {{ task.description }}
    </p>

    <div class="mt-3.5 flex items-center justify-between border-t border-line/70 pt-3">
      <div v-if="task.assignee_id" class="flex items-center gap-1.5">
        <AppAvatar
          :name="task.assignee_name ?? ''"
          :id="task.assignee_id"
          :src="task.assignee_avatar"
          size="xs"
        />
        <span class="max-w-28 truncate text-[11px] text-muted">
          {{ task.assignee_name }}
        </span>
      </div>
      <span v-else class="text-[11px] text-faint">Unassigned</span>

      <span
        v-if="formatDueDate(task.due_date)"
        :class="
          cn(
            'flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium tabular',
            formatDueDate(task.due_date)?.overdue
              ? 'bg-priority-urgent/10 text-priority-urgent'
              : 'bg-surface-2 text-muted',
          )
        "
      >
        <Calendar class="h-3 w-3" />
        {{ formatDueDate(task.due_date)?.label }}
      </span>
    </div>
  </div>
</template>
