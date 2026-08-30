<script setup lang="ts">
import { Calendar, MoreHorizontal, Plus, UserCircle2 } from '@lucide/vue'
import { VueDraggable } from 'vue-draggable-plus'
import type { BoardColumn, BoardTask } from '~/types/board'
import { colorFromId, columnAccent, initials } from '~/utils/board-style'

const props = defineProps<{
  columns: BoardColumn[]
  tasksByColumn: Record<string, BoardTask[]>
  hasFilters: boolean
  editingColumnId: string | null
  editingColumnTitle: string
  openColumnMenuId: string | null
  columnActionStatus: 'idle' | 'saving' | 'deleting'
}>()

const emit = defineEmits<{
  'update:editingColumnTitle': [value: string]
  updateColumns: [columns: BoardColumn[]]
  updateTasks: [columnId: string, tasks: BoardTask[]]
  createTask: [columnId: string]
  editTask: [task: BoardTask]
  addColumn: []
  toggleColumnMenu: [columnId: string]
  startColumnRename: [column: BoardColumn]
  cancelColumnRename: []
  commitColumnRename: [column: BoardColumn]
  openColumnAiTaskModal: [columnId: string]
  deleteColumn: [column: BoardColumn]
}>()

const GROUP = 'nuxt-kanban-board'
const COLUMN_GROUP = 'nuxt-kanban-columns'

const editableColumnTitle = computed({
  get: () => props.editingColumnTitle,
  set: (value) => emit('update:editingColumnTitle', value),
})

function taskCount(column: BoardColumn) {
  return props.tasksByColumn[column.id]?.length ?? 0
}

function priorityClass(priority: string) {
  const normalized = priority.toLowerCase()
  if (normalized === 'urgent') return 'text-priority-urgent before:bg-priority-urgent'
  if (normalized === 'high') return 'text-priority-high before:bg-priority-high'
  if (normalized === 'low') return 'text-priority-low before:bg-priority-low'
  return 'text-priority-medium before:bg-priority-medium'
}

function formatDueDate(value?: string | null) {
  if (!value) return null
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return null

  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const due = new Date(date)
  due.setHours(0, 0, 0, 0)

  return {
    label: new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' }).format(date),
    overdue: due < today,
  }
}
</script>

<template>
  <div class="flex h-full overflow-x-auto px-6 pb-6">
    <VueDraggable
      :model-value="columns"
      :group="COLUMN_GROUP"
      item-key="id"
      :animation="220"
      ghost-class="sortable-ghost"
      chosen-class="sortable-chosen"
      drag-class="sortable-drag"
      handle=".column-header-handle"
      class="flex h-full gap-5"
      @update:model-value="(next: BoardColumn[]) => emit('updateColumns', next)"
    >
      <article
        v-for="(column, index) in columns"
        :key="column.id"
        class="flex h-full w-82.5 shrink-0 flex-col rounded-2xl p-2.5 transition-colors"
        :style="{ backgroundColor: columnAccent(index).soft }"
      >
        <header class="column-header-handle mb-2 flex cursor-grab items-center gap-2 px-1.5 pt-1 active:cursor-grabbing">
          <span class="h-2.5 w-2.5 rounded-full" :style="{ backgroundColor: columnAccent(index).dot }" />
          <input
            v-if="editingColumnId === column.id"
            v-model="editableColumnTitle"
            :data-column-title-input="column.id"
            class="min-w-0 flex-1 rounded-lg border border-brand-500/30 bg-surface px-2 py-1 font-display text-[15px] font-bold tracking-tight text-ink outline-none ring-2 ring-brand-500/10"
            :disabled="columnActionStatus === 'saving'"
            @click.stop
            @mousedown.stop
            @keydown.enter.prevent="emit('commitColumnRename', column)"
            @keydown.esc.prevent="emit('cancelColumnRename')"
            @blur="emit('commitColumnRename', column)"
          />
          <h2
            v-else
            class="min-w-0 truncate font-display text-[15px] font-bold tracking-tight text-ink"
            title="Double-click to rename"
            @dblclick.stop="emit('startColumnRename', column)"
          >
            {{ column.title }}
          </h2>
          <span class="rounded-full bg-surface px-2 py-0.5 text-xs font-semibold tabular text-muted shadow-(--shadow-card)">
            {{ taskCount(column) }}
          </span>
          <div class="relative ml-auto flex items-center gap-0.5 text-faint" @mousedown.stop>
            <button
              type="button"
              class="rounded-lg p-1.5 transition-colors hover:bg-surface hover:text-ink"
              title="Add task"
              @click.stop="emit('createTask', column.id)"
            >
              <Plus class="h-4 w-4" />
            </button>
            <button
              type="button"
              class="rounded-lg p-1.5 transition-colors hover:bg-surface hover:text-ink"
              title="Column actions"
              @click.stop="emit('toggleColumnMenu', column.id)"
            >
              <MoreHorizontal class="h-4 w-4" />
            </button>
            <div
              v-if="openColumnMenuId === column.id"
              class="absolute right-0 top-8 z-30 w-44 rounded-2xl border border-line bg-surface p-1.5 text-xs shadow-(--shadow-lift)"
              @click.stop
            >
              <button class="w-full rounded-xl px-3 py-2 text-left font-medium text-muted transition-colors hover:bg-surface-2 hover:text-ink" @click="emit('openColumnAiTaskModal', column.id)">
                Generate with AI
              </button>
              <button class="w-full rounded-xl px-3 py-2 text-left font-medium text-muted transition-colors hover:bg-surface-2 hover:text-ink" @click="emit('startColumnRename', column)">
                Rename
              </button>
              <button class="w-full rounded-xl px-3 py-2 text-left font-medium text-priority-urgent transition-colors hover:bg-priority-urgent/10" @click="emit('deleteColumn', column)">
                Delete column
              </button>
            </div>
          </div>
        </header>

        <div class="flex min-h-0 flex-1 flex-col gap-2.5 px-0.5 pb-1">
          <VueDraggable
            :model-value="tasksByColumn[column.id] ?? []"
            :group="GROUP"
            item-key="id"
            :animation="200"
            :disabled="hasFilters"
            ghost-class="sortable-ghost"
            chosen-class="sortable-chosen"
            drag-class="sortable-drag"
            class="flex min-h-6 flex-1 flex-col gap-2.5 overflow-y-auto pr-1 no-scrollbar"
            @update:model-value="(next: BoardTask[]) => emit('updateTasks', column.id, next)"
          >
            <article
              v-for="task in tasksByColumn[column.id] ?? []"
              :key="task.id"
              class="group cursor-grab rounded-2xl border border-line bg-surface p-4 shadow-(--shadow-card) transition-shadow duration-200 hover:shadow-(--shadow-soft) active:cursor-grabbing"
              @click="emit('editTask', task)"
            >
              <span :class="['inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide before:h-1.5 before:w-1.5 before:rounded-full', priorityClass(task.priority)]">
                {{ task.priority }}
              </span>

              <p class="mt-2.5 text-[15px] font-bold leading-snug tracking-tight text-ink">
                {{ task.title }}
              </p>

              <p v-if="task.description" class="mt-1.5 line-clamp-2 text-[13px] leading-relaxed text-muted">
                {{ task.description }}
              </p>

              <div class="mt-3.5 flex items-center justify-between border-t border-line/70 pt-3">
                <div v-if="task.assignee_id" class="flex min-w-0 items-center gap-1.5">
                  <span
                    class="grid h-6 w-6 shrink-0 place-items-center rounded-full text-[10px] font-bold text-white"
                    :style="{ backgroundColor: colorFromId(task.assignee_id) }"
                  >
                    {{ initials(task.assignee_name ?? '') }}
                  </span>
                  <span class="max-w-28 truncate text-[11px] text-muted">
                    {{ task.assignee_name }}
                  </span>
                </div>
                <span v-else class="inline-flex items-center gap-1 text-[11px] text-faint">
                  <UserCircle2 class="h-3.5 w-3.5" /> Unassigned
                </span>

                <span
                  v-if="formatDueDate(task.due_date)"
                  :class="[
                    'flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium tabular',
                    formatDueDate(task.due_date)?.overdue
                      ? 'bg-priority-urgent/10 text-priority-urgent'
                      : 'bg-surface-2 text-muted',
                  ]"
                >
                  <Calendar class="h-3 w-3" />
                  {{ formatDueDate(task.due_date)?.label }}
                </span>
              </div>
            </article>
          </VueDraggable>

          <button
            type="button"
            class="shrink-0 flex items-center justify-center gap-1.5 rounded-xl border border-dashed border-line/80 bg-surface/70 py-2.5 text-xs font-medium text-faint shadow-(--shadow-card) transition-colors hover:border-ink/20 hover:bg-surface hover:text-muted"
            @click="emit('createTask', column.id)"
          >
            <Plus class="h-3.5 w-3.5" /> Add task
          </button>
        </div>
      </article>
    </VueDraggable>

    <button
      type="button"
      class="ml-5 flex h-11 w-75 shrink-0 items-center justify-center gap-1.5 rounded-2xl border border-dashed border-line bg-surface/40 px-5 text-sm font-semibold text-faint transition-colors hover:border-brand-500/40 hover:bg-surface hover:text-brand-600"
      @click="emit('addColumn')"
    >
      <Plus class="h-4 w-4" /> Add column
    </button>
  </div>
</template>

<style scoped>
.sortable-ghost {
  opacity: 0.4;
}

.sortable-chosen {
  cursor: grabbing;
}

.sortable-drag {
  transform: rotate(2deg);
  box-shadow: var(--shadow-lift);
}
</style>
