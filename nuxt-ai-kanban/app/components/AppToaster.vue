<script setup lang="ts">
import { Toaster } from 'vue-sonner'
</script>

<template>
  <ClientOnly>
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
  </ClientOnly>
</template>
