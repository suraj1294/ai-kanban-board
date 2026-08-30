<script setup lang="ts">
import { ref, watch } from 'vue'
import { toast } from 'vue-sonner'
import { Sparkles, Loader2, Check } from '@lucide/vue'
import { aiApi } from '@/api'
import AppModal from '@/components/ui/AppModal.vue'
import AppButton from '@/components/ui/AppButton.vue'
import { AppInput, AppSelect } from '@/components/ui/AppInput.vue'
import AppBadge from '@/components/ui/AppBadge.vue'
import type { Column, Task, Priority } from '@/types'

const props = defineProps<{
  open: boolean
  boardId: string
  columns: Column[]
  defaultColumnId?: string | null
}>()

const emit = defineEmits<{
  close: []
  created: [tasks: Task[]]
}>()

const goal = ref('')
const count = ref('6')
const columnId = ref(props.columns[0]?.id ?? '')
const loading = ref(false)
const suggestions = ref<Task[] | null>(null)

watch(
  () => props.open,
  (isOpen) => {
    if (isOpen) {
      goal.value = ''
      suggestions.value = null
      columnId.value = props.defaultColumnId ?? props.columns[0]?.id ?? ''
    }
  },
)

async function generate() {
  if (!goal.value.trim()) return
  loading.value = true
  suggestions.value = null
  try {
    const res = await aiApi.generateTasks(props.boardId, {
      goal: goal.value.trim(),
      count: Number(count.value),
    })
    suggestions.value = res.tasks
  } catch (err: any) {
    toast.error(err.message)
  } finally {
    loading.value = false
  }
}

async function addAll() {
  if (!goal.value.trim()) return
  loading.value = true
  try {
    const res = await aiApi.generateTasks(props.boardId, {
      goal: goal.value.trim(),
      count: Number(count.value),
      column_id: columnId.value,
    })
    emit('created', res.tasks)
    toast.success(`Added ${res.tasks.length} tasks`)
    emit('close')
  } catch (err: any) {
    toast.error(err.message)
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <AppModal :open="open" size="lg" @close="emit('close')">
    <template #default>
      <div class="mb-1 flex items-center gap-2">
        <Sparkles class="h-5 w-5 text-brand-500" />
        <h2 class="font-display text-lg font-semibold tracking-tight">AI Task Generator</h2>
      </div>
      <p class="mb-5 text-sm text-muted">Describe a goal and let AI draft a backlog.</p>

      <form class="space-y-4" @submit.prevent="generate">
        <AppInput
          label="Project goal"
          v-model="goal"
          placeholder="e.g. Build an e-commerce checkout flow"
          auto-focus
        />
        <div class="grid grid-cols-2 gap-4">
          <AppSelect v-model="count" label="Number of tasks">
            <option v-for="n in [4, 6, 8, 10]" :key="n" :value="String(n)">{{ n }} tasks</option>
          </AppSelect>
          <AppSelect v-model="columnId" label="Add to column">
            <option v-for="c in columns" :key="c.id" :value="c.id">{{ c.title }}</option>
          </AppSelect>
        </div>
        <AppButton v-if="!suggestions" type="submit" class="w-full" :loading="loading">
          <Sparkles class="h-4 w-4" /> Generate tasks
        </AppButton>
      </form>

      <!-- Loading -->
      <div v-if="loading && !suggestions" class="mt-5 flex items-center justify-center gap-2 py-8 text-muted">
        <Loader2 class="h-5 w-5 animate-spin text-brand-500" /> Thinking…
      </div>

      <!-- Results -->
      <div v-if="suggestions" class="mt-5 space-y-2">
        <p class="text-[11px] font-semibold uppercase tracking-widest text-faint tabular">
          {{ suggestions.length }} suggested tasks
        </p>
        <div class="max-h-72 space-y-2 overflow-y-auto pr-1">
          <div
            v-for="(t, i) in suggestions"
            :key="i"
            class="card rounded-2xl p-3.5"
          >
            <div class="flex items-start justify-between gap-2">
              <p class="text-sm font-medium">{{ t.title }}</p>
              <AppBadge :priority="t.priority" />
            </div>
            <p v-if="t.description" class="mt-1 text-xs text-muted">{{ t.description }}</p>
          </div>
        </div>
        <div class="flex justify-end gap-2 pt-2">
          <AppButton variant="ghost" :disabled="loading" @click="generate">Regenerate</AppButton>
          <AppButton :loading="loading" @click="addAll">
            <Check class="h-4 w-4" /> Add all to {{ columns.find((c) => c.id === columnId)?.title }}
          </AppButton>
        </div>
      </div>
    </template>
  </AppModal>
</template>
