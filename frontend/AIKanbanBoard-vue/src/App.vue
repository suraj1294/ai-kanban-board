<script setup lang="ts">
import { RouterView } from 'vue-router'
import { Toaster } from 'vue-sonner'
import AppLayout from '@/components/layout/AppLayout.vue'
</script>

<template>
  <RouterView v-slot="{ Component, route }">
    <Transition name="page" mode="out-in">
      <AppLayout v-if="route.meta.layout === 'app'">
        <component :is="Component" :key="route.path" />
      </AppLayout>
      <component v-else :is="Component" :key="route.path" />
    </Transition>
  </RouterView>

  <!-- Toast notifications -->
  <Toaster
    position="bottom-right"
    :toast-options="{
      style: {
        background: '#ffffff',
        color: '#16161d',
        border: '1px solid #e9e8f3',
        borderRadius: '999px',
        padding: '0.6rem 1rem',
        boxShadow: '0 8px 24px rgba(28,27,64,0.1)',
        fontSize: '0.875rem',
        fontWeight: '500',
      },
    }"
  />
</template>

<style>
.page-enter-active,
.page-leave-active {
  transition: opacity 0.2s cubic-bezier(0.16, 1, 0.3, 1), transform 0.2s cubic-bezier(0.16, 1, 0.3, 1);
}
.page-enter-from {
  opacity: 0;
  transform: translateY(6px);
}
.page-leave-to {
  opacity: 0;
  transform: translateY(-6px);
}
</style>
