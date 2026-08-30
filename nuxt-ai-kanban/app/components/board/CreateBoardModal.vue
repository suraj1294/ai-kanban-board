<script setup lang="ts">
import { X } from '@lucide/vue'
import { toast } from 'vue-sonner'

const COLORS = ['#2f8159', '#2c9c8f', '#6f9b54', '#d4a23c', '#c26a45', '#5f7da6'] as const

const props = defineProps<{
  open: boolean
}>()

const emit = defineEmits<{
  close: []
}>()

const boards = useBoards()
const form = reactive<{ title: string; description: string; color: string }>({
  title: '',
  description: '',
  color: COLORS[0],
})
const loading = ref(false)
const errorMessage = ref('')

watch(
  () => props.open,
  (open) => {
    errorMessage.value = ''
    if (open) return
    form.title = ''
    form.description = ''
    form.color = COLORS[0]
  },
)

async function submit() {
  if (loading.value) return

  const title = form.title.trim()
  if (!title) {
    errorMessage.value = 'Board title is required'
    toast.error(errorMessage.value)
    return
  }

  loading.value = true
  errorMessage.value = ''

  try {
    const board = await boards.create({
      title,
      description: form.description.trim(),
      color: form.color,
    })
    toast.success('Board created')
    emit('close')
    await navigateTo(`/board/${board.id}`)
  } catch (error) {
    errorMessage.value = error instanceof Error ? error.message : 'Could not create board'
    toast.error(errorMessage.value)
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <Teleport to="body">
    <Transition name="modal">
      <div v-if="open" class="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto p-4 sm:p-8">
        <button class="fixed inset-0 bg-ink/35 backdrop-blur-sm" aria-label="Close modal" @click="emit('close')" />

        <div class="card relative z-10 mt-8 w-full max-w-lg rounded-3xl p-6 shadow-(--shadow-lift)">
          <div class="mb-5 flex items-start justify-between gap-4">
            <div>
              <h2 class="font-display text-lg font-semibold tracking-tight">Create a board</h2>
              <p class="mt-1 text-sm text-muted">Boards start with Todo, In Progress, Review and Done.</p>
            </div>
            <button
              class="-mr-1 -mt-1 grid h-8 w-8 shrink-0 place-items-center rounded-full text-muted transition-colors hover:bg-surface-2 hover:text-ink"
              @click="emit('close')"
            >
              <X class="h-4.5 w-4.5" />
            </button>
          </div>

          <form class="space-y-4" @submit.prevent="submit">
            <div
              v-if="errorMessage"
              class="rounded-2xl border border-priority-urgent/20 bg-priority-urgent/5 px-3 py-2 text-sm text-priority-urgent"
              role="alert"
            >
              <p class="font-medium">Couldn’t create board</p>
              <p class="mt-0.5 text-xs opacity-90">{{ errorMessage }}</p>
            </div>

            <BoardAtomsBoardInput
              v-model="form.title"
              label="Board name"
              placeholder="Product Roadmap"
              autofocus
            />
            <BoardAtomsBoardTextarea
              v-model="form.description"
              label="Description (optional)"
              placeholder="What is this board about?"
              :rows="3"
            />

            <div class="space-y-1.5">
              <label class="block text-xs font-medium text-muted">Accent color</label>
              <div class="flex gap-2">
                <button
                  v-for="color in COLORS"
                  :key="color"
                  type="button"
                  :class="[
                    'h-7 w-7 rounded-full transition-transform',
                    form.color === color ? 'ring-2 ring-ink/70 ring-offset-2 ring-offset-surface' : 'hover:scale-110',
                  ]"
                  :style="{ backgroundColor: color }"
                  @click="form.color = color"
                />
              </div>
            </div>

            <div class="flex justify-end gap-2 pt-2">
              <BoardAtomsBoardButton type="button" variant="ghost" @click="emit('close')">
                Cancel
              </BoardAtomsBoardButton>
              <BoardAtomsBoardButton type="submit" :disabled="loading">
                {{ loading ? 'Creating…' : 'Create board' }}
              </BoardAtomsBoardButton>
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
