<script setup lang="ts">
import { cn, initials, colorFromId } from '@/utils/constants'

const props = withDefaults(
  defineProps<{
    name?: string
    id?: string
    src?: string | null
    size?: 'xs' | 'sm' | 'md' | 'lg'
  }>(),
  { name: '', id: '', src: null, size: 'md' },
)

const sizeMap: Record<string, string> = {
  xs: 'h-5.5 w-5.5 text-[10px]',
  sm: 'h-7 w-7 text-[11px]',
  md: 'h-9 w-9 text-sm',
  lg: 'h-11 w-11 text-base',
}

const bg = colorFromId(props.id || props.name)
</script>

<template>
  <div
    :class="
      cn(
        'inline-flex shrink-0 items-center justify-center rounded-full font-semibold text-white ring-2 ring-surface select-none',
        sizeMap[size],
      )
    "
    :style="{ backgroundColor: bg }"
    :title="name"
  >
    <img v-if="src" :src="src" :alt="name" class="h-full w-full rounded-full object-cover" />
    <span v-else>{{ initials(name) }}</span>
  </div>
</template>
