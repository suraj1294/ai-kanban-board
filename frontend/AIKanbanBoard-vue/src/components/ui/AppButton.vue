<script setup lang="ts">
import { Loader2 } from '@lucide/vue'
import { cn } from '@/utils/constants'

const variants: Record<string, string> = {
  primary:
    'brand-gradient text-white shadow-[var(--shadow-brand)] hover:brightness-[1.07] hover:shadow-[0_14px_34px_rgba(36,102,70,0.45)]',
  secondary:
    'bg-surface hover:bg-surface-2 text-ink border border-line shadow-[var(--shadow-card)] hover:shadow-[var(--shadow-soft)]',
  ghost: 'hover:bg-surface-2 text-muted hover:text-ink',
  danger:
    'bg-priority-urgent text-white shadow-[0_8px_20px_rgba(225,29,72,0.28)] hover:brightness-[1.06]',
  outline:
    'border border-line bg-surface hover:border-brand-300 hover:bg-surface-2 text-ink shadow-[var(--shadow-card)]',
  soft: 'bg-brand-50 text-brand-700 hover:bg-brand-100',
}

const sizes: Record<string, string> = {
  sm: 'h-8 px-3.5 text-xs gap-1.5',
  md: 'h-10 px-5 text-sm gap-2',
  lg: 'h-12 px-7 text-[15px] gap-2',
  icon: 'h-10 w-10',
  iconSm: 'h-8 w-8',
}

const props = withDefaults(
  defineProps<{
    variant?: keyof typeof variants
    size?: keyof typeof sizes
    loading?: boolean
    disabled?: boolean
    class?: string
  }>(),
  { variant: 'primary', size: 'md', loading: false, disabled: false },
)
</script>

<template>
  <button
    :class="
      cn(
        'inline-flex select-none items-center justify-center whitespace-nowrap rounded-full font-semibold transition-all duration-200 ease-[var(--ease-spring)] focus-ring disabled:pointer-events-none disabled:opacity-50 active:scale-[0.97]',
        variants[props.variant],
        sizes[props.size],
        props.class,
      )
    "
    :disabled="disabled || loading"
  >
    <Loader2 v-if="loading" class="h-4 w-4 animate-spin" />
    <slot />
  </button>
</template>
