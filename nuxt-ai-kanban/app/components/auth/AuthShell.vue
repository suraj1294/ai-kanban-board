<script setup lang="ts">
import { Sparkles, Zap } from '@lucide/vue'

withDefaults(
  defineProps<{
    title?: string
    subtitle?: string
  }>(),
  {
    title: 'Plan smarter, ship faster.',
    subtitle:
      'Turn a one-line goal into a prioritized backlog and keep your whole team moving in real time.',
  },
)
</script>

<template>
  <div class="flex min-h-screen">
    <div class="flex w-full items-center justify-center px-4 py-10 lg:w-1/2">
      <div class="w-full max-w-sm animate-in">
        <NuxtLink
          to="/"
          class="mb-8 flex items-center justify-center gap-2.5 font-semibold"
        >
          <div
            class="brand-gradient flex h-10 w-10 items-center justify-center rounded-2xl shadow-(--shadow-brand)"
          >
            <Zap class="h-5 w-5 fill-white text-white" />
          </div>
          <span class="font-display text-lg font-bold tracking-tight">Flowboard</span>
        </NuxtLink>

        <div class="card rounded-3xl p-8 shadow-(--shadow-soft)">
          <slot />
        </div>

        <slot name="footer" />
      </div>
    </div>

    <aside class="brand-gradient animate-gradient-pan relative hidden w-1/2 overflow-hidden lg:flex">
      <div class="pointer-events-none absolute inset-0 mix-blend-screen">
        <div
          class="absolute left-[-15%] top-[8%] h-72 w-[70%] rounded-[50%] blur-3xl"
          style="background: radial-gradient(closest-side, rgba(124,214,164,0.7), transparent)"
        />
        <div
          class="absolute right-[-15%] top-[34%] h-80 w-[72%] rounded-[50%] blur-3xl"
          style="background: radial-gradient(closest-side, rgba(150,236,186,0.55), transparent)"
        />
        <div
          class="absolute bottom-[6%] left-1/4 h-64 w-[55%] rounded-[50%] blur-3xl"
          style="background: radial-gradient(closest-side, rgba(196,250,216,0.5), transparent)"
        />
      </div>

      <div class="pointer-events-none absolute inset-0 bg-[#0b1f13]/10" />
      <div class="pointer-events-none absolute -right-20 -top-24 h-80 w-80 rounded-full bg-white/10 blur-3xl" />
      <div class="pointer-events-none absolute -bottom-20 -left-16 h-72 w-72 rounded-full bg-white/[0.07] blur-3xl" />

      <NuxtLink to="/" class="absolute left-8 top-8 z-10 flex items-center gap-2.5 text-white">
        <span class="flex h-9 w-9 items-center justify-center rounded-xl bg-white/15 ring-1 ring-inset ring-white/20">
          <Zap class="h-4.5 w-4.5 fill-white text-white" />
        </span>
        <span class="font-display text-lg font-bold tracking-tight">Flowboard</span>
      </NuxtLink>

      <div class="relative z-10 flex w-full flex-col items-center justify-center px-8 text-white">
        <AuthKanbanDemo class="w-full max-w-2xl" theme="dark" />

        <div class="mt-6 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-1.5 text-xs font-semibold backdrop-blur">
          <Sparkles class="h-3.5 w-3.5" /> AI is prioritizing your backlog
        </div>

        <div class="mt-10 max-w-sm text-center">
          <h2 class="font-display text-3xl font-semibold leading-tight tracking-tight">{{ title }}</h2>
          <p class="mt-3 leading-relaxed text-white/75">{{ subtitle }}</p>
        </div>
      </div>
    </aside>
  </div>
</template>
