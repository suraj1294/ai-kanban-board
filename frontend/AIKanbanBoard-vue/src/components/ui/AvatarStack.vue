<script setup lang="ts">
import AppAvatar from './AppAvatar.vue'
import type { PresenceUser } from '@/types'

defineProps<{
  users: PresenceUser[]
  size?: 'xs' | 'sm' | 'md'
  max?: number
}>()
</script>

<template>
  <div class="flex items-center" :class="{ '-space-x-1.5': size !== 'xs', '-space-x-1': size === 'xs' }">
    <AppAvatar
      v-for="(u, i) in users.slice(0, max ?? users.length)"
      :key="u.id"
      :name="u.name"
      :id="u.id"
      :src="u.avatar_url"
      :size="size ?? 'xs'"
      :class="i > 0 ? '-ml-1.5' : ''"
    />
    <span
      v-if="max && users.length > max"
      class="inline-flex h-5.5 w-5.5 shrink-0 items-center justify-center rounded-full bg-surface-2 text-[10px] font-semibold text-muted ring-2 ring-surface"
    >
      +{{ users.length - max }}
    </span>
  </div>
</template>
