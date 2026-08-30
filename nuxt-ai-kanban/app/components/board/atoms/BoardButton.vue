<script setup lang="ts">
const variants = {
  primary: 'brand-gradient text-white shadow-(--shadow-brand) hover:brightness-[1.07]',
  ghost: 'text-muted hover:bg-surface-2 hover:text-ink',
  outline: 'border border-line bg-surface text-ink shadow-(--shadow-card) hover:border-brand-300 hover:bg-surface-2',
} as const

const props = withDefaults(
  defineProps<{
    type?: 'button' | 'submit' | 'reset'
    variant?: keyof typeof variants
    disabled?: boolean
  }>(),
  {
    type: 'button',
    variant: 'primary',
    disabled: false,
  },
)
</script>

<template>
  <button
    class="focus-ring inline-flex h-10 select-none items-center justify-center gap-2 rounded-full px-5 text-sm font-semibold transition-all duration-200 ease-spring active:scale-[0.97] disabled:pointer-events-none disabled:opacity-50"
    :class="variants[props.variant]"
    :type="type"
    :disabled="disabled"
  >
    <slot />
  </button>
</template>
