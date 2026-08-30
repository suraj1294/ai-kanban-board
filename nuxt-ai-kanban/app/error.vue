<script setup lang="ts">
import { AlertTriangle, ArrowLeft, Home, RefreshCw } from '@lucide/vue'
import type { NuxtError } from '#app'

const props = defineProps<{
  error: NuxtError
}>()

const statusCode = computed(() => props.error.statusCode || 500)
const isNotFound = computed(() => statusCode.value === 404)
const title = computed(() => (isNotFound.value ? 'Page not found' : 'Something went wrong'))
const description = computed(() => {
  if (isNotFound.value) {
    return 'The page you’re looking for may have moved, been deleted, or never existed.'
  }

  return props.error.statusMessage || props.error.message || 'The app hit an unexpected error. You can retry or return to your dashboard.'
})

async function goDashboard() {
  await clearError({ redirect: '/dashboard' })
}

async function retry() {
  await clearError({ redirect: useRoute().fullPath || '/' })
}

function goBack() {
  if (import.meta.client && window.history.length > 1) {
    window.history.back()
    return
  }

  clearError({ redirect: '/dashboard' })
}
</script>

<template>
  <main class="relative flex min-h-screen items-center justify-center overflow-hidden bg-bg px-4 py-12 text-ink sm:px-6 lg:px-8">
    <div class="pointer-events-none absolute inset-0 -z-0">
      <div class="absolute right-[-10%] top-[-12%] h-96 w-96 rounded-full bg-brand-500/10 blur-3xl" />
      <div class="absolute bottom-[-18%] left-[-12%] h-[28rem] w-[28rem] rounded-full bg-brand-300/10 blur-3xl" />
    </div>

    <section class="card relative z-10 w-full max-w-2xl rounded-3xl p-6 text-center shadow-(--shadow-lift) sm:p-8" aria-labelledby="error-title">
      <div class="mx-auto mb-5 grid h-14 w-14 place-items-center rounded-2xl bg-brand-50 text-brand-600 shadow-(--shadow-card)">
        <AlertTriangle class="h-7 w-7" aria-hidden="true" />
      </div>

      <p class="text-xs font-bold uppercase tracking-[0.24em] text-brand-600">
        Error {{ statusCode }}
      </p>
      <h1 id="error-title" class="mt-2 font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">
        {{ title }}
      </h1>
      <p class="mx-auto mt-3 max-w-lg text-sm leading-relaxed text-muted sm:text-base">
        {{ description }}
      </p>

      <div class="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
        <button
          type="button"
          class="brand-gradient focus-ring inline-flex h-11 items-center justify-center gap-2 rounded-full px-5 text-sm font-semibold text-white shadow-(--shadow-brand) transition-all hover:brightness-[1.07]"
          @click="goDashboard"
        >
          <Home class="h-4 w-4" aria-hidden="true" />
          Go to dashboard
        </button>
        <button
          type="button"
          class="focus-ring inline-flex h-11 items-center justify-center gap-2 rounded-full border border-line bg-surface px-5 text-sm font-semibold text-ink shadow-(--shadow-card) transition-all hover:border-brand-300 hover:bg-surface-2"
          @click="goBack"
        >
          <ArrowLeft class="h-4 w-4" aria-hidden="true" />
          Go back
        </button>
        <button
          v-if="!isNotFound"
          type="button"
          class="focus-ring inline-flex h-11 items-center justify-center gap-2 rounded-full border border-line bg-surface px-5 text-sm font-semibold text-ink shadow-(--shadow-card) transition-all hover:border-brand-300 hover:bg-surface-2"
          @click="retry"
        >
          <RefreshCw class="h-4 w-4" aria-hidden="true" />
          Retry
        </button>
      </div>
    </section>
  </main>
</template>
