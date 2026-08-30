<script setup lang="ts">
import { ref, onMounted, onUnmounted, inject, computed, watch } from 'vue'
import { useRouter } from 'vue-router'
import { Search, Command, Bell, Plus, ChevronDown, LogOut } from '@lucide/vue'
import { useAuthStore } from '@/stores/auth'
import { useBoardsStore } from '@/stores/boards'
import { boardApi } from '@/api/boards'
import { getSocket } from '@/composables/useSocket'
import { relativeTime } from '@/utils/formatters'
import AppAvatar from '@/components/ui/AppAvatar.vue'
import AppButton from '@/components/ui/AppButton.vue'
import type { Activity } from '@/types'

const props = defineProps<{
  titleSlot?: boolean
  subtitle?: string
}>()

const auth = useAuthStore()
const boardsStore = useBoardsStore()
const router = useRouter()
const layout = inject<{ openCommand: () => void; openCreateBoard: () => void }>('layout')

const menuOpen = ref(false)
const menuRef = ref<HTMLElement | null>(null)
const notificationsOpen = ref(false)
const notificationsRef = ref<HTMLElement | null>(null)
const notifications = ref<Activity[]>([])
const notificationsLoading = ref(false)
const notificationsError = ref('')
const unreadCount = ref(0)
const socket = getSocket()

const boardTitles = computed(() => {
  const map = new Map<string, string>()
  boardsStore.boards.forEach((board) => map.set(board.id, board.title))
  return map
})

const topNotifications = computed(() => notifications.value.slice(0, 12))

function activityMessage(activity: Activity) {
  return activity.message || activity.entity_title || activity.action || 'New activity'
}

function boardLabel(boardId: string) {
  return boardTitles.value.get(boardId) || 'Board'
}

function mergeActivities(items: Activity[]) {
  const map = new Map<string, Activity>()
  ;[...items, ...notifications.value].forEach((activity) => {
    if (!map.has(activity.id)) map.set(activity.id, activity)
  })
  notifications.value = [...map.values()].sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
  )
}

async function loadNotifications() {
  if (!boardsStore.boards.length) {
    notifications.value = []
    notificationsError.value = ''
    return
  }

  notificationsLoading.value = true
  notificationsError.value = ''

  try {
    const results = await Promise.all(
      boardsStore.boards.map((board) => boardApi.activity(board.id, 5).catch(() => [])),
    )
    mergeActivities(results.flat())
    unreadCount.value = 0
  } catch (err: any) {
    notificationsError.value = err?.message || 'Could not load notifications.'
  } finally {
    notificationsLoading.value = false
  }
}

function toggleNotifications() {
  notificationsOpen.value = !notificationsOpen.value
  if (notificationsOpen.value) {
    unreadCount.value = 0
  }
}

async function logout() {
  await auth.logout()
  router.push('/login')
}

function onOutsideClick(e: MouseEvent) {
  if (menuRef.value && !menuRef.value.contains(e.target as Node)) {
    menuOpen.value = false
  }
  if (notificationsRef.value && !notificationsRef.value.contains(e.target as Node)) {
    notificationsOpen.value = false
  }
}

function onActivityNew(activity: Activity) {
  mergeActivities([activity])
  if (!notificationsOpen.value) unreadCount.value += 1
}

watch(notificationsOpen, (open) => {
  if (open) void loadNotifications()
})

onMounted(() => {
  document.addEventListener('mousedown', onOutsideClick)
  socket.on('activity:new', onActivityNew)
})

onUnmounted(() => {
  document.removeEventListener('mousedown', onOutsideClick)
  socket.off('activity:new', onActivityNew)
})
</script>

<template>
  <header
    class="glass sticky top-0 z-20 flex h-18 items-center gap-4 border-b px-6"
  >
    <!-- Left: title area -->
    <div class="min-w-0 shrink">
      <h1
        v-if="$slots.title"
        class="truncate font-display text-lg font-bold leading-tight tracking-tight text-ink"
      >
        <slot name="title" />
      </h1>
      <p v-if="subtitle" class="truncate text-xs text-muted">{{ subtitle }}</p>
    </div>

    <!-- Right: actions -->
    <div class="ml-auto flex items-center gap-2.5">
      <!-- Search → command menu -->
      <button
        class="hidden h-10 w-56 items-center gap-2.5 rounded-full border border-line bg-surface px-4 text-sm text-faint shadow-(--shadow-card) transition-all duration-200 hover:border-brand-300 hover:text-muted hover:shadow-(--shadow-soft) md:flex lg:w-64"
        @click="layout?.openCommand()"
      >
        <Search class="h-4 w-4 shrink-0" />
        <span class="flex-1 text-left">Search tasks, boards…</span>
        <kbd
          class="flex items-center gap-0.5 rounded-md bg-surface-2 px-1.5 py-0.5 text-[10px] font-semibold text-muted"
        >
          <Command class="h-3 w-3" />K
        </kbd>
      </button>

      <!-- Custom actions slot -->
      <slot name="actions" />

      <!-- Bell -->
      <div ref="notificationsRef" class="relative hidden sm:block">
        <button
          class="hidden h-10 w-10 items-center justify-center rounded-full border border-line bg-surface text-muted shadow-(--shadow-card) transition-all duration-200 hover:-translate-y-px hover:text-ink hover:shadow-(--shadow-soft) sm:flex"
          title="Notifications"
          @click="toggleNotifications"
        >
          <Bell class="h-4.5 w-4.5" />
          <span
            v-if="unreadCount > 0"
            class="absolute right-2 top-2 h-2.5 w-2.5 rounded-full bg-priority-urgent ring-2 ring-surface"
          />
        </button>

        <div
          v-if="notificationsOpen"
          class="card animate-in absolute right-0 mt-2 w-95 max-w-[calc(100vw-2rem)] rounded-3xl p-1.5 shadow-(--shadow-lift)"
        >
          <div class="flex items-center justify-between px-3 py-2">
            <div>
              <p class="text-sm font-semibold text-ink">Notifications</p>
              <p class="text-xs text-faint">Recent activity across your boards</p>
            </div>
            <button
              class="rounded-full px-2 py-1 text-[11px] font-medium text-muted transition-colors hover:bg-surface-2 hover:text-ink"
              @click="loadNotifications"
            >
              Refresh
            </button>
          </div>
          <div class="my-1 border-t" />

          <div v-if="notificationsLoading" class="space-y-2 p-2">
            <div v-for="i in 4" :key="i" class="skeleton h-14 rounded-2xl" />
          </div>

          <div v-else-if="notificationsError" class="px-3 py-8 text-center">
            <p class="text-sm font-medium text-ink">Couldn’t load notifications</p>
            <p class="mt-1 text-xs text-muted">{{ notificationsError }}</p>
          </div>

          <div v-else-if="!topNotifications.length" class="px-3 py-8 text-center">
            <p class="text-sm font-medium text-ink">No notifications yet</p>
            <p class="mt-1 text-xs text-muted">Activity from your boards will show up here.</p>
          </div>

          <ul v-else class="max-h-112 space-y-1 overflow-y-auto p-1 no-scrollbar">
            <li v-for="activity in topNotifications" :key="activity.id">
              <button
                class="flex w-full items-start gap-3 rounded-2xl px-3 py-2.5 text-left transition-colors hover:bg-surface-2"
                @click="notificationsOpen = false; router.push(`/board/${activity.board_id}`)"
              >
                <AppAvatar
                  :name="activity.user_name || 'Someone'"
                  :id="activity.user_id || activity.id"
                  :src="activity.user_avatar"
                  size="sm"
                />
                <div class="min-w-0 flex-1">
                  <p class="text-sm leading-snug text-ink">{{ activityMessage(activity) }}</p>
                  <div class="mt-1 flex items-center gap-2 text-[11px] text-faint">
                    <span class="truncate">{{ boardLabel(activity.board_id) }}</span>
                    <span>•</span>
                    <span>{{ relativeTime(activity.created_at) }}</span>
                  </div>
                </div>
              </button>
            </li>
          </ul>
        </div>
      </div>

      <!-- New board button -->
      <AppButton
        size="md"
        class="hidden sm:inline-flex"
        @click="layout?.openCreateBoard()"
      >
        <Plus class="h-4 w-4" /> New board
      </AppButton>

      <!-- User menu -->
      <div ref="menuRef" class="relative">
        <button
          class="flex items-center gap-2 rounded-full border border-line bg-surface py-1 pl-1 pr-2.5 shadow-(--shadow-card) transition-all duration-200 hover:border-brand-300 hover:shadow-(--shadow-soft)"
          @click="menuOpen = !menuOpen"
        >
          <AppAvatar
            :name="auth.user?.name ?? ''"
            :id="auth.user?.id ?? ''"
            :src="auth.user?.avatar_url"
            size="sm"
          />
          <span
            class="hidden max-w-28 truncate text-sm font-medium text-ink lg:block"
          >
            {{ auth.user?.name?.split(' ')[0] }}
          </span>
          <ChevronDown class="h-4 w-4 text-faint" />
        </button>

        <div
          v-if="menuOpen"
          class="card animate-in absolute right-0 mt-2 w-56 rounded-2xl p-1.5 shadow-(--shadow-lift)"
        >
          <div class="px-3 py-2">
            <p class="truncate text-sm font-semibold text-ink">{{ auth.user?.name }}</p>
            <p class="truncate text-xs text-faint">{{ auth.user?.email }}</p>
          </div>
          <div class="my-1 border-t" />
          <button
            class="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-sm text-priority-urgent transition-colors hover:bg-surface-2"
            @click="logout()"
          >
            <LogOut class="h-4 w-4" /> Log out
          </button>
        </div>
      </div>
    </div>
  </header>
</template>
