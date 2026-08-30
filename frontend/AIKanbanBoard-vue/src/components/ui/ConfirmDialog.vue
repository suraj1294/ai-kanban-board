<script setup lang="ts">
import AppModal from './AppModal.vue'
import AppButton from './AppButton.vue'

defineProps<{
  open: boolean
  title: string
  description: string
  confirmLabel?: string
  cancelLabel?: string
  danger?: boolean
}>()

const emit = defineEmits<{
  close: []
  confirm: []
}>()
</script>

<template>
  <AppModal :open="open" :title="title" :description="description" size="sm" @close="emit('close')">
    <template #footer>
      <AppButton variant="ghost" size="sm" @click="emit('close')">
        {{ cancelLabel || 'Cancel' }}
      </AppButton>
      <AppButton
        :variant="danger ? 'danger' : 'primary'"
        size="sm"
        @click="emit('confirm')"
      >
        {{ confirmLabel || 'Confirm' }}
      </AppButton>
    </template>
  </AppModal>
</template>
