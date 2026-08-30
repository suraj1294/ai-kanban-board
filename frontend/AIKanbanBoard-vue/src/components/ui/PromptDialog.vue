<script setup lang="ts">
import { ref } from 'vue'
import AppModal from './AppModal.vue'
import AppButton from './AppButton.vue'

const props = defineProps<{
  open: boolean
  title: string
  description: string
  label: string
  placeholder?: string
  submitLabel: string
}>()

const emit = defineEmits<{
  close: []
  submit: [value: string]
}>()

const value = ref('')

function handleSubmit() {
  const v = value.value.trim()
  if (!v) return
  emit('submit', v)
  value.value = ''
}
</script>

<template>
  <AppModal :open="open" :title="title" :description="description" size="sm" @close="emit('close')">
    <div class="mb-4">
      <label class="mb-1.5 block text-xs font-medium text-muted">{{ label }}</label>
      <input
        v-model="value"
        :placeholder="placeholder"
        class="input-base rounded-full"
        autofocus
        @keydown.enter="handleSubmit"
      />
    </div>
    <template #footer>
      <AppButton variant="ghost" size="sm" @click="emit('close')">Cancel</AppButton>
      <AppButton size="sm" @click="handleSubmit">{{ submitLabel }}</AppButton>
    </template>
  </AppModal>
</template>
