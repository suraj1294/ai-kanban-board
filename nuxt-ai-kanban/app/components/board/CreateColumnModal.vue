<script setup lang="ts">
const props = defineProps<{
  open: boolean
  title: string
  status: 'idle' | 'saving' | 'error'
  message?: string
}>()

const emit = defineEmits<{
  close: []
  save: []
  'update:title': [value: string]
}>()

const saving = computed(() => props.status === 'saving')
</script>

<template>
  <div
    v-if="open"
    class="fixed inset-0 z-50 flex items-center justify-center bg-black/35 px-4 backdrop-blur-sm"
    @click.self="emit('close')"
  >
    <form class="w-full max-w-md rounded-3xl border border-line bg-surface p-6 shadow-(--shadow-lift)" @submit.prevent="emit('save')">
      <div>
        <p class="text-xs font-bold uppercase tracking-wide text-brand-600">New column</p>
        <h2 class="mt-1 font-display text-2xl font-bold tracking-tight text-ink">Add a workflow column</h2>
        <p class="mt-1 text-sm text-muted">Create a new column at the end of this board.</p>
      </div>

      <label class="mt-5 block text-sm font-semibold text-ink" for="column-title">Column title</label>
      <input
        id="column-title"
        :value="title"
        class="mt-2 h-11 w-full rounded-2xl border border-line bg-surface-2 px-4 text-sm outline-none transition-all focus:border-brand-500/50 focus:ring-2 focus:ring-brand-500/15"
        placeholder="e.g. Backlog"
        :disabled="saving"
        autofocus
        @input="emit('update:title', ($event.target as HTMLInputElement).value)"
      />
      <p v-if="message" class="mt-2 text-sm text-priority-urgent">{{ message }}</p>

      <div class="mt-6 flex justify-end gap-2">
        <button
          type="button"
          class="rounded-full px-4 py-2 text-sm font-semibold text-muted transition-colors hover:bg-surface-2 hover:text-ink"
          :disabled="saving"
          @click="emit('close')"
        >
          Cancel
        </button>
        <button
          type="submit"
          class="rounded-full bg-brand-600 px-4 py-2 text-sm font-semibold text-white shadow-(--shadow-card) transition-colors hover:bg-brand-500 disabled:cursor-not-allowed disabled:opacity-60"
          :disabled="saving"
        >
          {{ saving ? 'Creating…' : 'Create column' }}
        </button>
      </div>
    </form>
  </div>
</template>
