<script setup lang="ts">
const props = withDefaults(
  defineProps<{
    name?: string
    id?: string
    src?: string | null
    size?: 'xs' | 'sm' | 'md' | 'lg'
  }>(),
  {
    name: '',
    id: '',
    src: null,
    size: 'md',
  },
)

const initials = computed(() => {
  const parts = props.name.trim().split(/\s+/).filter(Boolean)
  if (!parts.length) return 'U'
  return parts.slice(0, 2).map((part) => part[0]?.toUpperCase()).join('')
})

const hue = computed(() => {
  const source = props.id || props.name || 'user'
  return [...source].reduce((acc, char) => acc + char.charCodeAt(0), 0) % 360
})

const sizeClass = computed(() => {
  if (props.size === 'xs') return 'h-6 w-6 text-[10px]'
  if (props.size === 'sm') return 'h-8 w-8 text-xs'
  if (props.size === 'lg') return 'h-16 w-16 text-lg'
  return 'h-10 w-10 text-sm'
})
</script>

<template>
  <img
    v-if="src"
    :src="src"
    :alt="name"
    :class="['shrink-0 rounded-full object-cover ring-1 ring-line', sizeClass]"
  >
  <span
    v-else
    :class="['grid shrink-0 place-items-center rounded-full font-display font-bold text-white ring-1 ring-line', sizeClass]"
    :style="{ background: `linear-gradient(135deg, hsl(${hue}, 45%, 42%), hsl(${(hue + 36) % 360}, 48%, 54%))` }"
  >
    {{ initials }}
  </span>
</template>
