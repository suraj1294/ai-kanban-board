<script setup lang="ts">
import { CheckCircle2, Search } from '@lucide/vue'
import type { BoardMember } from '~/types/board'

const props = defineProps<{
  search: string
  filterPriority: string
  filterAssignee: string
  priorities: readonly string[]
  members: readonly BoardMember[]
  filteredTaskCount: number
  hasFilters: boolean
}>()

const emit = defineEmits<{
  'update:search': [value: string]
  'update:filterPriority': [value: string]
  'update:filterAssignee': [value: string]
  clear: []
}>()

const searchModel = computed({
  get: () => props.search,
  set: (value) => emit('update:search', value),
})

const priorityModel = computed({
  get: () => props.filterPriority,
  set: (value) => emit('update:filterPriority', value),
})

const assigneeModel = computed({
  get: () => props.filterAssignee,
  set: (value) => emit('update:filterAssignee', value),
})
</script>

<template>
  <div class="flex flex-wrap items-center gap-2.5 py-1">
    <div class="relative">
      <Search class="pointer-events-none absolute left-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-faint" />
      <input
        v-model="searchModel"
        placeholder="Search tasks"
        class="h-9 w-52 rounded-full border border-line bg-surface pl-9 pr-4 text-xs shadow-(--shadow-card) outline-none transition-all duration-200 focus:border-brand-500/50 focus:ring-2 focus:ring-brand-500/15"
      />
    </div>

    <select
      v-model="priorityModel"
      class="h-9 rounded-full border border-line bg-surface px-3 text-xs font-medium text-muted shadow-(--shadow-card) outline-none transition-all duration-200 focus:border-brand-500/50 focus:ring-2 focus:ring-brand-500/15"
    >
      <option value="">All priorities</option>
      <option v-for="priority in priorities" :key="priority" :value="priority">
        {{ priority }}
      </option>
    </select>

    <select
      v-model="assigneeModel"
      class="h-9 rounded-full border border-line bg-surface px-3 text-xs font-medium text-muted shadow-(--shadow-card) outline-none transition-all duration-200 focus:border-brand-500/50 focus:ring-2 focus:ring-brand-500/15"
    >
      <option value="">All assignees</option>
      <option v-for="member in members" :key="member.id" :value="member.id">
        {{ member.name }}
      </option>
    </select>

    <button
      v-if="hasFilters"
      class="rounded-full px-3 py-1.5 text-xs font-medium text-faint transition-colors hover:bg-surface-2 hover:text-ink"
      @click="emit('clear')"
    >
      Clear
    </button>

    <span class="ml-auto inline-flex items-center gap-1.5 rounded-full bg-surface-2 px-3 py-1 text-xs font-medium tabular text-muted">
      <CheckCircle2 class="h-3.5 w-3.5" /> {{ filteredTaskCount }} tasks
    </span>
  </div>
</template>
