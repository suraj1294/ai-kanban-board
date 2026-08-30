<script setup lang="ts">
import { Check, Loader2, Sparkles } from '@lucide/vue'
import type { AiTaskSuggestion, BoardColumn } from '~/types/board'

const props = defineProps<{
  open: boolean
  goal: string
  count: number
  columnId: string
  suggestions: readonly AiTaskSuggestion[] | null
  status: 'idle' | 'generating' | 'saving' | 'error'
  message?: string
  columns: readonly BoardColumn[]
}>()

const emit = defineEmits<{
  close: []
  generate: []
  addAll: []
  'update:goal': [value: string]
  'update:count': [value: number]
  'update:columnId': [value: string]
}>()

const busy = computed(() => props.status === 'generating' || props.status === 'saving')
const targetColumnTitle = computed(() => props.columns.find((column) => column.id === props.columnId)?.title ?? 'column')

function priorityClass(priority: string) {
  if (priority === 'urgent') return 'text-priority-urgent before:bg-priority-urgent'
  if (priority === 'high') return 'text-priority-high before:bg-priority-high'
  if (priority === 'low') return 'text-priority-low before:bg-priority-low'
  return 'text-priority-medium before:bg-priority-medium'
}
</script>

<template>
  <div
    v-if="open"
    class="fixed inset-0 z-50 flex items-center justify-center bg-black/35 px-4 backdrop-blur-sm"
    @click.self="emit('close')"
  >
    <div class="card max-h-[88vh] w-full max-w-2xl overflow-y-auto rounded-3xl p-6 shadow-(--shadow-lift) no-scrollbar">
      <div class="mb-1 flex items-center gap-2">
        <Sparkles class="h-5 w-5 text-brand-500" />
        <h2 class="font-display text-lg font-semibold tracking-tight text-ink">AI Task Generator</h2>
      </div>
      <p class="mb-5 text-sm text-muted">Describe a goal and let AI draft a backlog.</p>

      <form class="space-y-4" @submit.prevent="emit('generate')">
        <div>
          <label class="mb-1.5 block text-xs font-medium text-muted" for="ai-goal">Project goal</label>
          <input
            id="ai-goal"
            :value="goal"
            class="input-base rounded-full"
            placeholder="e.g. Build an e-commerce checkout flow"
            :disabled="busy"
            autofocus
            @input="emit('update:goal', ($event.target as HTMLInputElement).value)"
          />
        </div>

        <div class="grid grid-cols-2 gap-4">
          <div>
            <label class="mb-1.5 block text-xs font-medium text-muted" for="ai-count">Number of tasks</label>
            <select
              id="ai-count"
              :value="count"
              class="input-base cursor-pointer appearance-none rounded-full pr-8"
              :disabled="busy"
              @change="emit('update:count', Number(($event.target as HTMLSelectElement).value))"
            >
              <option v-for="option in [4, 6, 8, 10]" :key="option" :value="option">{{ option }} tasks</option>
            </select>
          </div>

          <div>
            <label class="mb-1.5 block text-xs font-medium text-muted" for="ai-column">Add to column</label>
            <select
              id="ai-column"
              :value="columnId"
              class="input-base cursor-pointer appearance-none rounded-full pr-8"
              :disabled="busy"
              @change="emit('update:columnId', ($event.target as HTMLSelectElement).value)"
            >
              <option value="" disabled>Select column</option>
              <option v-for="column in columns" :key="column.id" :value="column.id">
                {{ column.title }}
              </option>
            </select>
          </div>
        </div>

        <p v-if="message" class="text-sm text-priority-urgent">{{ message }}</p>

        <button
          v-if="!suggestions"
          type="submit"
          class="inline-flex h-10 w-full items-center justify-center gap-2 rounded-full bg-brand-600 px-5 text-sm font-semibold text-white shadow-(--shadow-brand) transition-colors hover:bg-brand-500 disabled:cursor-not-allowed disabled:opacity-60"
          :disabled="busy || !goal.trim()"
        >
          <Loader2 v-if="status === 'generating'" class="h-4 w-4 animate-spin" />
          <Sparkles v-else class="h-4 w-4" />
          {{ status === 'generating' ? 'Generating…' : 'Generate tasks' }}
        </button>
      </form>

      <div v-if="status === 'generating' && !suggestions" class="mt-5 flex items-center justify-center gap-2 py-8 text-muted">
        <Loader2 class="h-5 w-5 animate-spin text-brand-500" /> Thinking…
      </div>

      <div v-if="suggestions" class="mt-5 space-y-2">
        <p class="text-[11px] font-semibold uppercase tracking-widest text-faint tabular">
          {{ suggestions.length }} suggested tasks
        </p>
        <div class="max-h-72 space-y-2 overflow-y-auto pr-1">
          <div
            v-for="(task, index) in suggestions"
            :key="`${task.title}-${index}`"
            class="card rounded-2xl p-3.5"
          >
            <div class="flex items-start justify-between gap-2">
              <p class="text-sm font-medium text-ink">{{ task.title }}</p>
              <span :class="['inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide before:h-1.5 before:w-1.5 before:rounded-full', priorityClass(task.priority)]">
                {{ task.priority }}
              </span>
            </div>
            <p v-if="task.description" class="mt-1 text-xs text-muted">{{ task.description }}</p>
          </div>
        </div>
        <div class="flex items-center justify-between gap-2 pt-2">
          <button
            type="button"
            class="rounded-full px-4 py-2 text-sm font-semibold text-muted transition-colors hover:bg-surface-2 hover:text-ink disabled:cursor-not-allowed disabled:opacity-60"
            :disabled="busy"
            @click="emit('close')"
          >
            Cancel
          </button>

          <div class="flex justify-end gap-2">
            <button
              type="button"
              class="rounded-full px-4 py-2 text-sm font-semibold text-muted transition-colors hover:bg-surface-2 hover:text-ink disabled:cursor-not-allowed disabled:opacity-60"
              :disabled="busy"
              @click="emit('generate')"
            >
              Regenerate
            </button>
            <button
              type="button"
              class="inline-flex h-10 items-center gap-2 rounded-full bg-brand-600 px-5 text-sm font-semibold text-white shadow-(--shadow-brand) transition-colors hover:bg-brand-500 disabled:cursor-not-allowed disabled:opacity-60"
              :disabled="busy || !columnId"
              @click="emit('addAll')"
            >
              <Loader2 v-if="status === 'saving'" class="h-4 w-4 animate-spin" />
              <Check v-else class="h-4 w-4" />
              {{ status === 'saving' ? 'Adding…' : `Add all to ${targetColumnTitle}` }}
            </button>
          </div>
        </div>
      </div>

      <div v-else class="mt-6 flex justify-end">
        <button
          type="button"
          class="rounded-full px-4 py-2 text-sm font-semibold text-muted transition-colors hover:bg-surface-2 hover:text-ink disabled:cursor-not-allowed disabled:opacity-60"
          :disabled="busy"
          @click="emit('close')"
        >
          Cancel
        </button>
      </div>
    </div>
  </div>
</template>
