<script setup lang="ts">
import { cn, priorityMeta } from '@/utils/constants'
import type { Priority } from '@/types'

const props = defineProps<{
  priority: Priority
}>()

const meta = priorityMeta(props.priority)
</script>

<template>
  <span
    :class="
      cn(
        'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider',
      )
    "
    :style="{ backgroundColor: `${meta.color}14`, color: meta.color }"
  >
    <span
      class="h-1.5 w-1.5 rounded-full"
      :style="{ backgroundColor: meta.color }"
    />
    {{ meta.label }}
  </span>
</template>
