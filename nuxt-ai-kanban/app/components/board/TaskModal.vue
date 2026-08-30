<script setup lang="ts">
import { GitBranch, Loader2, Trash2, X } from '@lucide/vue'
import { toast } from 'vue-sonner'
import type { AiTaskSuggestion, BoardColumn, BoardMember, BoardTask, TaskPriority } from '~/types/board'

const PRIORITIES: Array<{ value: TaskPriority; label: string }> = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
  { value: 'urgent', label: 'Urgent' },
]

const props = defineProps<{
  open: boolean
  task?: BoardTask | null
  defaultColumnId?: string | null
  columns: readonly BoardColumn[]
  members: readonly BoardMember[]
  actionStatus?: 'idle' | 'saving' | 'deleting' | 'error'
  actionMessage?: string
  aiBreakdownStatus?: 'idle' | 'loading' | 'error'
  aiBreakdownMessage?: string
  aiBreakdownSubtasks?: readonly AiTaskSuggestion[]
}>()

const emit = defineEmits<{
  close: []
  save: [data: {
    title: string
    description: string | null
    priority: TaskPriority
    due_date: string | null
    assignee_id: string | null
    column_id?: string
  }]
  delete: [taskId: string]
  breakdown: [taskId: string]
}>()

const isEdit = computed(() => Boolean(props.task))
const form = reactive({
  title: '',
  description: '',
  priority: 'medium' as TaskPriority,
  due_date: '',
  assignee_id: '',
  column_id: '',
})

function toDateInput(value?: string | null): string {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return date.toISOString().slice(0, 10)
}

function resetForm() {
  if (props.task) {
    form.title = props.task.title || ''
    form.description = props.task.description || ''
    form.priority = PRIORITIES.some((priority) => priority.value === props.task?.priority)
      ? props.task.priority as TaskPriority
      : 'medium'
    form.due_date = toDateInput(props.task.due_date)
    form.assignee_id = props.task.assignee_id || ''
    form.column_id = props.task.column_id
    return
  }

  form.title = ''
  form.description = ''
  form.priority = 'medium'
  form.due_date = ''
  form.assignee_id = ''
  form.column_id = props.defaultColumnId || props.columns[0]?.id || ''
}

watch(
  () => props.open,
  (open) => {
    if (open) resetForm()
  },
)

watch(
  () => props.task,
  () => {
    if (props.open) resetForm()
  },
)

function submit() {
  const title = form.title.trim()
  if (!title) {
    toast.error('Task title is required')
    return
  }

  emit('save', {
    title,
    description: form.description.trim() || null,
    priority: form.priority,
    due_date: form.due_date || null,
    assignee_id: form.assignee_id || null,
    column_id: isEdit.value ? undefined : form.column_id,
  })
}

function deleteTask() {
  if (!props.task?.id || props.actionStatus === 'deleting') return
  emit('delete', props.task.id)
}

function breakdownTask() {
  if (!props.task?.id || props.aiBreakdownStatus === 'loading') return
  emit('breakdown', props.task.id)
}

function priorityClass(priority: string) {
  const normalized = priority.toLowerCase()
  if (normalized === 'urgent') return 'text-priority-urgent before:bg-priority-urgent'
  if (normalized === 'high') return 'text-priority-high before:bg-priority-high'
  if (normalized === 'low') return 'text-priority-low before:bg-priority-low'
  return 'text-priority-medium before:bg-priority-medium'
}
</script>

<template>
  <Teleport to="body">
    <Transition name="modal">
      <div v-if="open" class="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto p-4 sm:p-8">
        <button class="fixed inset-0 bg-ink/35 backdrop-blur-sm" aria-label="Close modal" @click="emit('close')" />

        <div class="card relative z-10 w-full max-w-lg rounded-3xl p-6 shadow-(--shadow-lift)">
          <div class="mb-5 flex items-start justify-between gap-4">
            <h2 class="font-display text-lg font-semibold tracking-tight text-ink">
              {{ isEdit ? 'Edit task' : 'New task' }}
            </h2>
            <button
              type="button"
              class="-mr-1 -mt-1 grid h-8 w-8 shrink-0 place-items-center rounded-full text-muted transition-colors hover:bg-surface-2 hover:text-ink"
              aria-label="Close modal"
              @click="emit('close')"
            >
              <X class="h-4.5 w-4.5" />
            </button>
          </div>

          <form class="space-y-4" @submit.prevent="submit">
            <div
              v-if="actionStatus === 'error' && actionMessage"
              class="rounded-2xl border border-priority-urgent/20 bg-priority-urgent/5 px-3 py-2 text-sm text-priority-urgent"
              role="alert"
            >
              <p class="font-medium">Couldn’t save task</p>
              <p class="mt-0.5 text-xs opacity-90">{{ actionMessage }}</p>
            </div>

            <BoardAtomsBoardInput
              v-model="form.title"
              label="Title"
              placeholder="What needs to be done?"
              autofocus
            />

            <BoardAtomsBoardTextarea
              v-model="form.description"
              label="Description"
              placeholder="Add more detail…"
              :rows="4"
            />

            <p v-if="aiBreakdownStatus === 'error' && aiBreakdownMessage" class="rounded-2xl border border-priority-urgent/20 bg-priority-urgent/5 px-3 py-2 text-sm text-priority-urgent">
              {{ aiBreakdownMessage }}
            </p>

            <div class="grid gap-4 sm:grid-cols-2">
              <label class="block">
                <span class="mb-1.5 block text-xs font-medium text-muted">Priority</span>
                <select v-model="form.priority" class="input-base cursor-pointer appearance-none rounded-full pr-10">
                  <option v-for="priority in PRIORITIES" :key="priority.value" :value="priority.value">
                    {{ priority.label }}
                  </option>
                </select>
              </label>

              <label class="block">
                <span class="mb-1.5 block text-xs font-medium text-muted">Due date</span>
                <input v-model="form.due_date" type="date" class="input-base rounded-full">
              </label>
            </div>

            <div class="grid gap-4 sm:grid-cols-2">
              <label class="block">
                <span class="mb-1.5 block text-xs font-medium text-muted">Assignee</span>
                <select v-model="form.assignee_id" class="input-base cursor-pointer appearance-none rounded-full pr-10">
                  <option value="">Unassigned</option>
                  <option v-for="member in members" :key="member.id" :value="member.id">
                    {{ member.name }}
                  </option>
                </select>
              </label>

              <label v-if="!isEdit" class="block">
                <span class="mb-1.5 block text-xs font-medium text-muted">Column</span>
                <select v-model="form.column_id" class="input-base cursor-pointer appearance-none rounded-full pr-10">
                  <option v-for="column in columns" :key="column.id" :value="column.id">
                    {{ column.title }}
                  </option>
                </select>
              </label>
            </div>

            <div class="flex flex-wrap items-center justify-between gap-2 pt-2">
              <button
                v-if="isEdit"
                type="button"
                class="inline-flex h-10 items-center justify-center gap-2 rounded-full px-5 text-sm font-semibold text-priority-urgent transition-all hover:bg-surface-2 disabled:pointer-events-none disabled:opacity-50"
                :disabled="actionStatus === 'saving' || actionStatus === 'deleting' || aiBreakdownStatus === 'loading'"
                @click="deleteTask"
              >
                <Loader2 v-if="actionStatus === 'deleting'" class="h-4 w-4 animate-spin" />
                <Trash2 v-else class="h-4 w-4" />
                Delete
              </button>
              <span v-else />

              <div class="flex flex-wrap justify-end gap-2">
                <button
                  v-if="isEdit"
                  type="button"
                  class="inline-flex h-10 items-center justify-center gap-2 rounded-full border border-line bg-surface px-5 text-sm font-semibold text-ink shadow-(--shadow-card) transition-all hover:border-brand-300 hover:bg-surface-2 disabled:pointer-events-none disabled:opacity-50"
                  :disabled="actionStatus === 'saving' || actionStatus === 'deleting' || aiBreakdownStatus === 'loading'"
                  @click="breakdownTask"
                >
                  <Loader2 v-if="aiBreakdownStatus === 'loading'" class="h-4 w-4 animate-spin" />
                  <GitBranch v-else class="h-4 w-4" />
                  {{ aiBreakdownStatus === 'loading' ? 'Generating…' : 'AI breakdown' }}
                </button>
                <button
                  type="submit"
                  class="brand-gradient inline-flex h-10 items-center justify-center gap-2 rounded-full px-5 text-sm font-semibold text-white shadow-(--shadow-brand) transition-all hover:brightness-[1.07] hover:shadow-[0_14px_34px_rgba(36,102,70,0.45)] disabled:pointer-events-none disabled:opacity-50"
                  :disabled="actionStatus === 'saving' || actionStatus === 'deleting' || aiBreakdownStatus === 'loading'"
                >
                  <Loader2 v-if="actionStatus === 'saving'" class="mr-2 h-4 w-4 animate-spin" />
                  {{ isEdit ? 'Save' : 'Create task' }}
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.modal-enter-active,
.modal-leave-active {
  transition: opacity 0.22s cubic-bezier(0.16, 1, 0.3, 1);
}
.modal-enter-from,
.modal-leave-to {
  opacity: 0;
}
.modal-enter-active > div:last-child,
.modal-leave-active > div:last-child {
  transition: all 0.22s cubic-bezier(0.16, 1, 0.3, 1);
}
.modal-enter-from > div:last-child {
  opacity: 0;
  transform: scale(0.97) translateY(10px);
}
.modal-leave-to > div:last-child {
  opacity: 0;
  transform: scale(0.98) translateY(8px);
}
</style>
