<script setup lang="ts">
import { toast } from 'vue-sonner'
import { Activity, Bell, ChevronDown, Command, FileText, LogOut, Menu, Plus, Search, Sparkles, Users } from '@lucide/vue'
import type { BoardMember } from '~/types/board'

withDefaults(
  defineProps<{
    title?: string
    subtitle?: string
    boardActionsVisible?: boolean
    accentColor?: string | null
    members?: readonly BoardMember[]
  }>(),
  {
    title: '',
    subtitle: '',
    boardActionsVisible: false,
    accentColor: null,
    members: () => [],
  },
)

const emit = defineEmits<{
  toggleMobileSidebar: []
}>()

const auth = useAuth()
const realtime = useRealtime()
const appShell = useAppShell()
const menuOpen = ref(false)
const menuRef = ref<HTMLElement | null>(null)
const activityUnreadCount = useState<number>('board-activity:topbar-unread', () => 0)

async function logout() {
  realtime.disconnect()
  await auth.logout()
  toast.success('Logged out')
  await navigateTo('/login')
}

function showComingSoon(feature: string) {
  toast.info(`${feature} will be added in a later stage.`)
}

function onOutsideClick(e: MouseEvent) {
  if (menuRef.value && !menuRef.value.contains(e.target as Node)) {
    menuOpen.value = false
  }
}

onMounted(() => document.addEventListener('mousedown', onOutsideClick))
onUnmounted(() => document.removeEventListener('mousedown', onOutsideClick))
</script>

<template>
  <header class="glass sticky top-0 z-20 flex h-18 items-center gap-4 border-b px-4 sm:px-6">
    <button
      class="grid h-10 w-10 place-items-center rounded-full border border-line bg-surface text-muted shadow-(--shadow-card) transition-colors hover:bg-surface-2 hover:text-ink md:hidden"
      title="Open navigation"
      @click="emit('toggleMobileSidebar')"
    >
      <Menu class="h-5 w-5" />
    </button>

    <div class="min-w-0 shrink">
      <h1 class="flex items-center gap-2 truncate font-display text-lg font-bold leading-tight tracking-tight text-ink">
        <span v-if="accentColor" class="h-2.5 w-2.5 shrink-0 rounded-full" :style="{ backgroundColor: accentColor }" />
        <span class="truncate">{{ title }}</span>
      </h1>
      <p v-if="subtitle" class="truncate text-xs text-muted">{{ subtitle }}</p>
    </div>

    <div class="ml-auto flex items-center gap-2.5">
      <button
        class="hidden h-10 w-56 items-center gap-2.5 rounded-full border border-line bg-surface px-4 text-sm text-faint shadow-(--shadow-card) transition-all duration-200 hover:border-brand-300 hover:text-muted hover:shadow-(--shadow-soft) md:flex lg:w-64"
        @click="appShell.openSearch"
      >
        <Search class="h-4 w-4 shrink-0" />
        <span class="flex-1 text-left">Search tasks, boards…</span>
        <kbd class="flex items-center gap-0.5 rounded-md bg-surface-2 px-1.5 py-0.5 text-[10px] font-semibold text-muted">
          <Command class="h-3 w-3" />K
        </kbd>
      </button>

      <template v-if="boardActionsVisible">
        <button
          class="relative hidden h-10 w-10 items-center justify-center rounded-full text-muted transition-all duration-200 hover:bg-surface-2 hover:text-ink lg:flex"
          title="Activity"
          @click="appShell.openActivity"
        >
          <Activity class="h-4.5 w-4.5" />
          <span
            v-if="activityUnreadCount > 0"
            class="absolute right-1.5 top-1.5 grid h-4 min-w-4 place-items-center rounded-full bg-priority-urgent px-1 text-[10px] font-bold leading-none text-white ring-2 ring-surface"
          >
            {{ activityUnreadCount > 9 ? '9+' : activityUnreadCount }}
          </span>
        </button>
        <button
          v-if="members.length"
          class="mr-1 hidden items-center -space-x-2 sm:flex"
          title="Board members"
          @click="appShell.openMembers"
        >
          <span
            v-for="member in members.slice(0, 4)"
            :key="member.id"
            class="relative inline-flex"
            :title="`${member.name}${member.is_online ? ' is online' : ''}`"
          >
            <LayoutAppAvatar
              :name="member.name"
              :id="member.id"
              :src="member.avatar_url"
              size="sm"
              class="ring-2 ring-surface"
            />
            <span
              v-if="member.is_online"
              class="absolute left-0 top-0 h-2.5 w-2.5 rounded-full border-2 border-surface bg-priority-low shadow-sm"
              aria-label="Online"
            />
          </span>
          <span v-if="members.length > 4" class="grid h-8 w-8 place-items-center rounded-full bg-surface-2 text-[10px] font-bold text-muted ring-2 ring-surface">
            +{{ members.length - 4 }}
          </span>
        </button>
        <button
          class="hidden h-10 w-10 items-center justify-center rounded-full text-muted transition-all duration-200 hover:bg-surface-2 hover:text-ink lg:flex"
          title="Members"
          @click="appShell.openMembers"
        >
          <Users class="h-4.5 w-4.5" />
        </button>
        <button
          class="hidden h-10 items-center justify-center gap-2 rounded-full border border-line bg-white px-4 text-sm font-bold text-ink shadow-(--shadow-card) transition-all duration-200 hover:-translate-y-px hover:shadow-(--shadow-soft) lg:inline-flex"
          @click="appShell.openAiSummary"
        >
          <FileText class="h-4 w-4" /> Summary
        </button>
        <button
          class="hidden h-10 items-center justify-center gap-2 rounded-full bg-[#2f6f4e] px-4 text-sm font-bold text-white shadow-(--shadow-brand) transition-all duration-200 hover:-translate-y-px hover:bg-[#285f43] lg:inline-flex"
          @click="appShell.openAiTasks"
        >
          <Sparkles class="h-4 w-4" /> AI tasks
        </button>
      </template>

      <button
        class="hidden h-10 w-10 items-center justify-center rounded-full border border-line bg-surface text-muted shadow-(--shadow-card) transition-all duration-200 hover:-translate-y-px hover:text-ink hover:shadow-(--shadow-soft) sm:flex"
        title="Notifications"
        @click="showComingSoon('Notifications')"
      >
        <Bell class="h-4.5 w-4.5" />
      </button>

      <button
        class="focus-ring brand-gradient hidden h-10 select-none items-center justify-center gap-2 rounded-full px-5 text-sm font-semibold text-white shadow-(--shadow-brand) transition-all duration-200 ease-spring hover:brightness-[1.07] active:scale-[0.97] sm:inline-flex"
        @click="appShell.openCreateBoard"
      >
        <Plus class="h-4 w-4" /> New board
      </button>

      <div ref="menuRef" class="relative">
        <button
          class="flex items-center gap-2 rounded-full border border-line bg-surface py-1 pl-1 pr-2.5 shadow-(--shadow-card) transition-all duration-200 hover:border-brand-300 hover:shadow-(--shadow-soft)"
          @click="menuOpen = !menuOpen"
        >
          <LayoutAppAvatar :name="auth.user.value?.name ?? ''" :id="auth.user.value?.id ?? ''" :src="auth.user.value?.avatar_url" size="sm" />
          <span class="hidden max-w-28 truncate text-sm font-medium text-ink lg:block">
            {{ auth.user.value?.name?.split(' ')[0] }}
          </span>
          <ChevronDown class="h-4 w-4 text-faint" />
        </button>

        <div v-if="menuOpen" class="card animate-in absolute right-0 mt-2 w-56 rounded-2xl p-1.5 shadow-(--shadow-lift)">
          <div class="px-3 py-2">
            <p class="truncate text-sm font-semibold text-ink">{{ auth.user.value?.name }}</p>
            <p class="truncate text-xs text-faint">{{ auth.user.value?.email }}</p>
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
