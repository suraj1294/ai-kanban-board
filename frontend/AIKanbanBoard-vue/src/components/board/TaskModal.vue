<script setup lang="ts">
import { ref, watch } from 'vue'
import { toast } from 'vue-sonner'
import { Trash2, GitBranch, Loader2 } from '@lucide/vue'
import { PRIORITIES, cn } from '@/utils/constants'
import AppModal from '@/components/ui/AppModal.vue'
import AppButton from '@/components/ui/AppButton.vue'
import { AppInput, AppTextarea, AppSelect } from '@/components/ui/AppInput.vue'
import type { Task, Column, Member, Priority } from '@/types'

const props = defineProps<{
  open: boolean
  task?: Task | null
  defaultColumnId?: string | null
  columns: Column[]
  members: Member[]
  actionStatus?: 'idle' | 'saving' | 'deleting' | 'error'
  actionMessage?: string
  breakdownStatus?: 'idle' | 'loading' | 'success' | 'error'
  breakdownAddedCount?: number
  breakdownMessage?: string
}>()

const emit = defineEmits<{
  close: []
  save: [data: { title: string; description: string | null; priority: Priority; due_date: string | null; assignee_id: string | null; column_id?: string }]
  delete: [taskId: string]
  breakdown: [task: Task]
}>()

function toDateInput(value: string | null | undefined): string {
  if (!value) return ''
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return ''
  return d.toISOString().slice(0, 10)
}

function empty(columnId?: string) {
  return {
    title: '',
    description: '',
    priority: 'medium' as Priority,
    due_date: '',
    assignee_id: '',
    column_id: columnId || props.columns[0]?.id || '',
  }
}

const isEdit = ref(false)
const form = ref(empty())

watch(
  () => props.open,
  (isOpen) => {
    if (!isOpen) return
    isEdit.value = Boolean(props.task)
    if (props.task) {
      form.value = {
        title: props.task.title || '',
        description: props.task.description || '',
        priority: props.task.priority || 'medium',
        due_date: toDateInput(props.task.due_date),
        assignee_id: props.task.assignee_id || '',
        column_id: props.task.column_id,
      }
    } else {
      form.value = empty(props.defaultColumnId ?? undefined)
    }
  },
)

const setForm = (key: string) => (e: Event) => {
  form.value = { ...form.value, [key]: (e.target as HTMLInputElement).value }
}

async function onSubmit() {
  if (!form.value.title.trim()) {
    toast.error('Title is required')
    return
  }
  const payload = {
    title: form.value.title.trim(),
    description: form.value.description.trim() || null,
    priority: form.value.priority,
    due_date: form.value.due_date || null,
    assignee_id: form.value.assignee_id || null,
    column_id: !isEdit.value ? form.value.column_id : undefined,
  }
  emit('save', payload)
}

async function handleDelete() {
  if (!props.task?.id || props.actionStatus === 'deleting') return
  emit('delete', props.task.id)
}

async function handleBreakdown() {
  if (
    !props.task ||
    props.breakdownStatus === 'loading' ||
    props.actionStatus === 'saving' ||
    props.actionStatus === 'deleting'
  ) return
  emit('breakdown', props.task)
}
</script>

<template>
  <AppModal :open="open" size="md" @close="emit('close')">
    <h2 class="font-display text-lg font-semibold tracking-tight">
      {{ isEdit ? 'Edit task' : 'New task' }}
    </h2>

    <form class="mt-4 space-y-4" @submit.prevent="onSubmit">
      <AppInput
        label="Title"
        :model-value="form.title"
        placeholder="What needs to be done?"
        auto-focus
        @update:model-value="form.title = $event"
      />
      <AppTextarea
        label="Description"
        :model-value="form.description"
        :rows="4"
        placeholder="Add more detail…"
        @update:model-value="form.description = $event"
      />

      <div class="grid grid-cols-2 gap-4">
        <AppSelect :model-value="form.priority" label="Priority" @update:model-value="form.priority = $event as Priority">
          <option v-for="p in PRIORITIES" :key="p.value" :value="p.value">{{ p.label }}</option>
        </AppSelect>
        <AppInput
          label="Due date"
          type="date"
          :model-value="form.due_date"
          @update:model-value="form.due_date = $event"
        />
      </div>

      <div class="grid grid-cols-2 gap-4">
        <AppSelect :model-value="form.assignee_id" label="Assignee" @update:model-value="form.assignee_id = $event">
          <option value="">Unassigned</option>
          <option v-for="m in members" :key="m.id" :value="m.id">{{ m.name }}</option>
        </AppSelect>
        <AppSelect v-if="!isEdit" :model-value="form.column_id" label="Column" @update:model-value="form.column_id = $event">
          <option v-for="c in columns" :key="c.id" :value="c.id">{{ c.title }}</option>
        </AppSelect>
      </div>

      <div class="flex items-center justify-between gap-2 pt-2">
        <div>
          <AppButton
            v-if="isEdit"
            type="button"
            variant="ghost"
            class="text-priority-urgent"
            :loading="props.actionStatus === 'deleting'"
            :disabled="props.actionStatus === 'saving'"
            @click="handleDelete"
          >
            <Trash2 v-if="props.actionStatus !== 'deleting'" class="h-4 w-4" /> Delete
          </AppButton>
        </div>
        <div class="flex gap-2">
          <AppButton
            v-if="isEdit"
            type="button"
            variant="outline"
            :disabled="props.breakdownStatus === 'loading' || props.actionStatus === 'saving' || props.actionStatus === 'deleting'"
            @click="handleBreakdown"
          >
            <Loader2 v-if="props.breakdownStatus === 'loading'" class="h-4 w-4 animate-spin" />
            <GitBranch v-else class="h-4 w-4" />
            {{ props.breakdownStatus === 'loading' ? 'Generating…' : 'AI breakdown' }}
          </AppButton>
          <AppButton type="submit" :loading="props.actionStatus === 'saving'" :disabled="props.actionStatus === 'deleting'">
            {{ isEdit ? 'Save' : 'Create task' }}
          </AppButton>
        </div>
      </div>

      <div
        v-if="props.actionStatus === 'error' && props.actionMessage"
        class="rounded-2xl border border-priority-urgent/20 bg-priority-urgent/5 px-3 py-2 text-sm text-priority-urgent"
      >
        <p class="font-medium">Could not save changes</p>
        <p class="mt-0.5 text-xs opacity-90">{{ props.actionMessage }}</p>
      </div>

      <div
        v-if="isEdit && props.breakdownStatus && props.breakdownStatus !== 'idle'"
        :class="
          cn(
            'rounded-2xl border px-3 py-2 text-sm',
            props.breakdownStatus === 'loading' && 'border-brand-200 bg-brand-50/70 text-brand-700',
            props.breakdownStatus === 'success' && 'border-emerald-200 bg-emerald-50 text-emerald-700',
            props.breakdownStatus === 'error' && 'border-priority-urgent/20 bg-priority-urgent/5 text-priority-urgent',
          )
        "
      >
        <div class="flex items-start gap-2">
          <Loader2 v-if="props.breakdownStatus === 'loading'" class="mt-0.5 h-4 w-4 shrink-0 animate-spin" />
          <GitBranch v-else class="mt-0.5 h-4 w-4 shrink-0" />
          <div>
            <p class="font-medium">
              {{ props.breakdownStatus === 'loading' ? 'AI breakdown in progress' : props.breakdownStatus === 'success' ? 'AI breakdown complete' : 'AI breakdown failed' }}
            </p>
            <p class="mt-0.5 text-xs opacity-90">
              {{ props.breakdownMessage }}
            </p>
          </div>
        </div>
      </div>
    </form>
  </AppModal>
</template>
