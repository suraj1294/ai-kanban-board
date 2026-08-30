<script setup lang="ts">
import AppSpinner from './AppSpinner.vue'

defineProps<{
  label?: string
}>()
</script>

<template>
  <div class="flex h-full items-center justify-center">
    <div class="flex flex-col items-center gap-3">
      <AppSpinner />
      <p v-if="label" class="text-sm text-muted">{{ label }}</p>
    </div>
  </div>
</template>
