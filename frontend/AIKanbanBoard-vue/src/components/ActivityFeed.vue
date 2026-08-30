<script setup lang="ts">
import { ref, watch, onUnmounted } from 'vue'
import { Activity, X } from '@lucide/vue'
import { boardApi } from '@/api'
import { getSocket } from '@/composables/useSocket'
import AppAvatar from '@/components/ui/AppAvatar.vue'
import { relativeTime } from '@/utils/formatters'
import type { Activity as ActivityType } from '@/types'

const props = defineProps<{
  open: boolean
  boardId: string
}>()

const emit = defineEmits<{
  close: []
}>()

const activities = ref<ActivityType[]>([])
const loading = ref(true)

watch(
  () => props.open,
  (isOpen) => {
    if (!isOpen) return
    loading.value = true
    boardApi
      .activity(props.boardId, 50)
      .then((a) => { activities.value = a })
      .catch(() => {})
      .finally(() => { loading.value = false })
  },
)

// Live updates via socket
const socket = getSocket()
socket.on('activity:new', (a: ActivityType) => {
  activities.value = [a, ...activities.value].slice(0, 80)
})

onUnmounted(() => {
  socket.off('activity:new')
})
</script>

<template>
  <Transition name="slide">
    <div v-if="open">
      <div class="fixed inset-0 z-30 bg-ink/35 backdrop-blur-sm" @click="emit('close')" />
      <aside
        class="glass fixed right-0 top-0 z-40 flex h-full w-80 flex-col border-l"
      >
        <div class="flex items-center justify-between border-b px-4 py-4">
          <h3 class="flex items-center gap-2 font-display text-sm font-semibold tracking-tight">
            <Activity class="h-4 w-4 text-brand-500" /> Activity
          </h3>
          <button
            class="rounded p-1 text-muted hover:bg-surface-2 hover:text-ink"
            @click="emit('close')"
          >
            <X class="h-4 w-4" />
          </button>
        </div>

        <div class="flex-1 overflow-y-auto p-3">
          <!-- Loading -->
          <div v-if="loading" class="space-y-3">
            <div v-for="i in 6" :key="i" class="skeleton h-12 rounded-lg" />
          </div>

          <!-- Empty -->
          <p v-else-if="!activities.length" class="px-2 py-8 text-center text-sm text-faint">
            No activity yet.
          </p>

          <!-- List -->
          <ul v-else class="space-y-1">
            <li
              v-for="a in activities"
              :key="a.id"
              class="flex gap-3 rounded-lg px-2 py-2 hover:bg-surface-2"
            >
              <AppAvatar
                :name="a.user_name || 'System'"
                :id="a.user_id || a.id"
                size="xs"
              />
              <div class="min-w-0">
                <p class="text-sm leading-snug text-muted">{{ (a as any).message || a.action }}</p>
                <p class="mt-0.5 text-[11px] text-faint">{{ relativeTime(a.created_at) }}</p>
              </div>
            </li>
          </ul>
        </div>
      </aside>
    </div>
  </Transition>
</template>

<style scoped>
.slide-enter-active,
.slide-leave-active {
  transition: transform 0.3s cubic-bezier(0.16, 1, 0.3, 1);
}
.slide-enter-from,
.slide-leave-to {
  transform: translateX(100%);
}
</style>
