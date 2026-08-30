<script setup lang="ts">
const variants = {
  primary:
    'brand-gradient text-white shadow-(--shadow-brand) hover:brightness-[1.07] hover:shadow-[0_14px_34px_rgba(36,102,70,0.45)]',
  outline:
    'border border-line bg-surface text-ink shadow-(--shadow-card) hover:border-brand-300 hover:bg-surface-2',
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
    class="focus-ring inline-flex h-12 w-full select-none items-center justify-center gap-2 rounded-full px-7 text-[15px] font-semibold transition-all duration-200 ease-spring active:scale-[0.97] disabled:pointer-events-none disabled:opacity-50"
    :class="variants[props.variant]"
    :type="type"
    :disabled="disabled"
  >
    <slot />
  </button>
</template>
