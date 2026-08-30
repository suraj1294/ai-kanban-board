<script setup lang="ts">
import type { BoardColumn } from '~/types/board'

const props = defineProps<{
  column: BoardColumn | null
  status?: 'idle' | 'saving' | 'deleting'
}>()

const emit = defineEmits<{
  close: []
  confirm: []
}>()
</script>

<template>
  <div
    v-if="props.column"
    class="fixed inset-0 z-50 flex items-center justify-center bg-black/35 px-4 backdrop-blur-sm"
    @click.self="emit('close')"
  >
    <div class="w-full max-w-md rounded-3xl border border-line bg-surface p-6 shadow-(--shadow-lift)">
      <p class="text-xs font-bold uppercase tracking-wide text-priority-urgent">Delete column</p>
      <h2 class="mt-1 font-display text-2xl font-bold tracking-tight text-ink">Delete “{{ props.column.title }}”?</h2>
      <p class="mt-2 text-sm leading-relaxed text-muted">
        Tasks in this column will also be deleted because this matches the current database cascade behavior.
      </p>

      <div class="mt-6 flex justify-end gap-2">
        <button
          type="button"
          class="rounded-full px-4 py-2 text-sm font-semibold text-muted transition-colors hover:bg-surface-2 hover:text-ink"
          :disabled="status === 'deleting'"
          @click="emit('close')"
        >
          Cancel
        </button>
        <button
          type="button"
          class="rounded-full bg-priority-urgent px-4 py-2 text-sm font-semibold text-white shadow-(--shadow-card) transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
          :disabled="status === 'deleting'"
          @click="emit('confirm')"
        >
          {{ status === 'deleting' ? 'Deleting…' : 'Delete column' }}
        </button>
      </div>
    </div>
  </div>
</template>
