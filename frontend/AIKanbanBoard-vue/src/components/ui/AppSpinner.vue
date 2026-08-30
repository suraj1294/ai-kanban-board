<script setup lang="ts">
import { cn } from '@/utils/constants'

defineProps<{
  label?: string
}>()
</script>

<template>
  <div class="inline-flex items-center gap-2 text-sm text-muted">
    <svg
      class="h-4 w-4 animate-spin text-brand-500"
      xmlns="http://www.w3.org/2000/svg"
      fill="none"
      viewBox="0 0 24 24"
    >
      <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4" />
      <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
    </svg>
    <span v-if="label">{{ label }}</span>
  </div>
</template>
