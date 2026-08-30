<script setup lang="ts">
defineProps<{
  title: string
  message: string
}>()
</script>

<template>
  <div
    class="rounded-2xl border border-priority-urgent/20 bg-priority-urgent/5 px-3 py-2 text-sm text-priority-urgent"
    role="alert"
  >
    <p class="font-medium">{{ title }}</p>
    <p class="mt-0.5 text-xs opacity-90">{{ message }}</p>
  </div>
</template>
