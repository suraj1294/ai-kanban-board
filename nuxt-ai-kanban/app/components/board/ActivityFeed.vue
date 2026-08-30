<script setup lang="ts">
import { Activity, Loader2, X } from '@lucide/vue'
import type { BoardActivity } from '~/types/board'
import { relativeTime } from '~/utils/formatters'

const props = defineProps<{
  open: boolean
  boardId: string
}>()

const emit = defineEmits<{
  close: []
}>()

const activityState = useBoardActivity(() => props.boardId)
const activities = activityState.activities
const loading = activityState.loading
const error = activityState.error

watch(
  () => props.open,
  (isOpen) => {
    if (isOpen) {
      activityState.markRead()
      loadActivity()
    }
  },
)

watch(
  () => props.boardId,
  () => {
    if (props.open) loadActivity()
  },
)

async function loadActivity() {
  if (!props.boardId || loading.value) return

  try {
    await activityState.loadActivity(50)
  } catch {
    // Error state is owned by useBoardActivity.
  }
}

function activityMessage(activity: BoardActivity) {
  return activity.message || activity.action || 'New activity'
}
</script>

<template>
  <Transition name="activity-slide">
    <div v-if="open">
      <button class="fixed inset-0 z-30 bg-ink/35 backdrop-blur-sm" aria-label="Close activity panel" @click="emit('close')" />
      <aside class="glass fixed right-0 top-0 z-40 flex h-full w-80 flex-col border-l">
        <div class="flex items-center justify-between border-b px-4 py-4">
          <h3 class="flex items-center gap-2 font-display text-sm font-semibold tracking-tight text-ink">
            <Activity class="h-4 w-4 text-brand-500" /> Activity
          </h3>
          <button
            type="button"
            class="rounded p-1 text-muted transition-colors hover:bg-surface-2 hover:text-ink"
            @click="emit('close')"
          >
            <X class="h-4 w-4" />
          </button>
        </div>

        <div class="flex-1 overflow-y-auto p-3">
          <div v-if="loading" class="space-y-3">
            <div v-for="i in 6" :key="i" class="skeleton h-12 rounded-lg" />
          </div>

          <div v-else-if="error" class="rounded-2xl border border-priority-urgent/20 bg-priority-urgent/5 p-4 text-center">
            <p class="text-sm font-medium text-priority-urgent">Couldn't load activity</p>
            <p class="mt-1 text-xs text-muted">{{ error }}</p>
            <button class="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-brand-600 hover:text-brand-500" @click="loadActivity">
              <Loader2 v-if="loading" class="h-3.5 w-3.5 animate-spin" /> Retry
            </button>
          </div>

          <p v-else-if="!activities.length" class="px-2 py-8 text-center text-sm text-faint">
            No activity yet.
          </p>

          <ul v-else class="space-y-1">
            <li
              v-for="activity in activities"
              :key="activity.id"
              class="flex gap-3 rounded-lg px-2 py-2 transition-colors hover:bg-surface-2"
            >
              <LayoutAppAvatar
                :name="activity.user_name || 'System'"
                :id="activity.user_id || activity.id"
                :src="activity.user_avatar"
                size="xs"
              />
              <div class="min-w-0">
                <p class="text-sm leading-snug text-muted">{{ activityMessage(activity) }}</p>
                <p class="mt-0.5 text-[11px] text-faint">{{ relativeTime(activity.created_at) }}</p>
              </div>
            </li>
          </ul>
        </div>
      </aside>
    </div>
  </Transition>
</template>

<style scoped>
.activity-slide-enter-active,
.activity-slide-leave-active {
  transition: transform 0.3s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.2s ease;
}

.activity-slide-enter-from,
.activity-slide-leave-to {
  opacity: 0;
  transform: translateX(100%);
}
</style>
