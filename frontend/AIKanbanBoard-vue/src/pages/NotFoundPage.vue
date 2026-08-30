<script setup lang="ts">
import { RouterLink } from 'vue-router'
import AppButton from '@/components/ui/AppButton.vue'
</script>

<template>
  <div class="flex min-h-screen flex-col items-center justify-center gap-4 text-center">
    <p class="font-display text-8xl font-bold tracking-tight tabular text-gradient">404</p>
    <h1 class="font-display text-2xl font-semibold tracking-tight">Page not found</h1>
    <p class="max-w-sm text-muted">
      The page you're looking for doesn't exist or may have been moved.
    </p>
    <RouterLink to="/dashboard">
      <AppButton class="mt-2">Back to dashboard</AppButton>
    </RouterLink>
  </div>
</template>
