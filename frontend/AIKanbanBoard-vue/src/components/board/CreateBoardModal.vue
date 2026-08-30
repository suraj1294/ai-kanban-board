<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { toast } from 'vue-sonner'
import { useBoardsStore } from '@/stores/boards'
import AppModal from '@/components/ui/AppModal.vue'
import AppButton from '@/components/ui/AppButton.vue'
import { AppInput, AppTextarea } from '@/components/ui/AppInput.vue'
import { cn } from '@/utils/constants'

const COLORS = [
  '#2f8159', '#2c9c8f', '#6f9b54',
  '#d4a23c', '#c26a45', '#5f7da6',
]

const props = defineProps<{
  open: boolean
}>()

const emit = defineEmits<{
  close: []
}>()

const boardsStore = useBoardsStore()
const router = useRouter()

const form = ref({ title: '', description: '', color: COLORS[0]! })
const loading = ref(false)

async function onSubmit() {
  if (!form.value.title.trim()) return
  loading.value = true
  try {
    const board = await boardsStore.create(form.value)
    toast.success('Board created')
    emit('close')
    form.value = { title: '', description: '', color: COLORS[0]! }
    router.push(`/board/${board.id}`)
  } catch (err: any) {
    toast.error(err.message)
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <AppModal
    :open="open"
    title="Create a board"
    description="Boards start with Todo, In Progress, Review and Done."
    @close="emit('close')"
  >
    <form class="space-y-4" @submit.prevent="onSubmit">
      <AppInput
        label="Board name"
        v-model="form.title"
        placeholder="Product Roadmap"
        auto-focus
      />
      <AppTextarea
        label="Description (optional)"
        v-model="form.description"
        :rows="3"
        placeholder="What is this board about?"
      />
      <div class="space-y-1.5">
        <label class="block text-xs font-medium text-muted">Accent color</label>
        <div class="flex gap-2">
          <button
            v-for="c in COLORS"
            :key="c"
            type="button"
            :class="
              cn(
                'h-7 w-7 rounded-full transition-transform',
                form.color === c
                  ? 'ring-2 ring-ink/70 ring-offset-2 ring-offset-surface'
                  : 'hover:scale-110',
              )
            "
            :style="{ backgroundColor: c }"
            @click="form.color = c"
          />
        </div>
      </div>
      <div class="flex justify-end gap-2 pt-2">
        <AppButton type="button" variant="ghost" @click="emit('close')">Cancel</AppButton>
        <AppButton type="submit" :loading="loading">Create board</AppButton>
      </div>
    </form>
  </AppModal>
</template>
