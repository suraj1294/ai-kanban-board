<script setup lang="ts">
import { toast } from 'vue-sonner'
import {
  Plus,
  LayoutDashboard,
  Zap,
  CheckSquare,
  Calendar,
  Users,
  Settings,
  ChevronLeft,
  ChevronRight,
  HelpCircle,
  LogOut,
  Sparkles,
} from '@lucide/vue'

const props = withDefaults(
  defineProps<{
    collapsed: boolean
    forceVisible?: boolean
  }>(),
  {
    forceVisible: false,
  },
)

const emit = defineEmits<{
  toggle: []
  command: []
}>()

const route = useRoute()
const auth = useAuth()
const boardsState = useBoards()
const appShell = useAppShell()

const menuItems = [
  { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/my-tasks', icon: CheckSquare, label: 'My Tasks' },
  { to: '/calendar', icon: Calendar, label: 'Calendar' },
  { to: '/team', icon: Users, label: 'Team' },
]

const sidebarClass = computed(() => [
  'fixed inset-y-3 left-3 z-40 flex-col overflow-hidden rounded-3xl border border-line bg-surface/90 shadow-soft backdrop-blur-xl transition-all duration-300 ease-spring',
  props.forceVisible ? 'flex' : 'hidden md:flex',
  props.collapsed ? 'w-18' : 'w-63',
])

async function logout() {
  await auth.logout()
  toast.success('Logged out')
  await navigateTo('/login')
}

function isActive(path: string) {
  return route.path === path || (path !== '/dashboard' && route.path.startsWith(`${path}/`))
}

function showComingSoon(feature: string) {
  toast.info(`${feature} will be added in a later stage.`)
}
</script>

<template>
  <aside :class="sidebarClass">
    <div class="flex h-16 items-center gap-2.5 px-3.5">
      <div class="brand-gradient grid h-10 w-10 shrink-0 place-items-center rounded-2xl shadow-(--shadow-brand)">
        <Zap class="h-5 w-5 fill-white text-white" />
      </div>
      <span v-if="!collapsed" class="flex-1 truncate font-display text-[17px] font-bold tracking-tight text-ink">
        Flowboard
      </span>
      <button
        v-if="!collapsed"
        class="grid h-7 w-7 shrink-0 place-items-center rounded-lg text-faint transition-colors hover:bg-surface-2 hover:text-ink"
        title="Collapse sidebar"
        @click="emit('toggle')"
      >
        <ChevronLeft class="h-4 w-4" />
      </button>
    </div>

    <div v-if="collapsed" class="flex justify-center pb-1">
      <button
        class="grid h-7 w-7 place-items-center rounded-lg text-faint transition-colors hover:bg-surface-2 hover:text-ink"
        title="Expand sidebar"
        @click="emit('toggle')"
      >
        <ChevronRight class="h-4 w-4" />
      </button>
    </div>

    <div v-if="collapsed" class="mx-auto my-2 h-px w-6 bg-line" />
    <p v-else class="px-4 pb-1.5 pt-4 text-[11px] font-semibold uppercase tracking-[0.12em] text-faint">
      Menu
    </p>

    <nav class="space-y-1 px-3">
      <NuxtLink v-for="item in menuItems" :key="item.to" :to="item.to" custom v-slot="{ navigate }">
        <button
          :title="collapsed ? item.label : undefined"
          :class="[
            'group relative flex h-11 w-full items-center rounded-2xl text-sm font-medium transition-colors duration-200',
            collapsed ? 'mx-auto w-11 justify-center' : 'gap-3 px-3',
            isActive(item.to) ? 'bg-brand-50 font-semibold text-brand-700' : 'text-muted hover:bg-surface-2 hover:text-ink',
          ]"
          @click="navigate"
        >
          <span v-if="isActive(item.to) && !collapsed" class="absolute left-0 top-1/2 h-5 w-1 -translate-y-1/2 rounded-r-full bg-brand-500" />
          <component :is="item.icon" class="h-5 w-5 shrink-0" />
          <span v-if="!collapsed" class="flex-1 truncate text-left">{{ item.label }}</span>
        </button>
      </NuxtLink>
    </nav>

    <div :class="['mt-2 flex h-7 items-center', collapsed ? 'justify-center' : 'justify-between px-4']">
      <span v-if="!collapsed" class="text-[11px] font-semibold uppercase tracking-[0.12em] text-faint">
        Boards
      </span>
      <button
        class="rounded-md p-1 text-faint transition-colors hover:bg-surface-2 hover:text-brand-600"
        title="New board"
        @click="appShell.openCreateBoard"
      >
        <Plus class="h-4 w-4" />
      </button>
    </div>

    <div class="mt-1 flex-1 space-y-0.5 overflow-y-auto overflow-x-hidden px-3 pb-2 no-scrollbar">
      <template v-if="boardsState.loading.value">
        <div
          v-for="i in 4"
          :key="i"
          :class="['flex h-10 items-center gap-3', collapsed ? 'justify-center' : 'px-1']"
        >
          <div class="skeleton h-7 w-7 shrink-0 rounded-lg" />
          <div v-if="!collapsed" class="skeleton h-3 flex-1 rounded" />
        </div>
      </template>

      <div v-else-if="boardsState.error.value && !collapsed" class="px-3 py-2">
        <p class="text-xs text-priority-urgent">Couldn’t load boards.</p>
        <button class="mt-1 text-[11px] font-semibold text-brand-600 hover:text-brand-500" @click="boardsState.refresh()">
          Retry
        </button>
      </div>

      <p v-else-if="!boardsState.boards.value.length && !collapsed" class="px-3 py-2 text-xs text-faint">
        No boards yet
      </p>

      <NuxtLink
        v-for="board in boardsState.boards.value"
        v-else
        :key="board.id"
        :to="`/board/${board.id}`"
        custom
        v-slot="{ navigate }"
      >
        <button
          :title="board.title"
          :class="[
            'flex h-10 w-full items-center rounded-2xl text-sm transition-colors duration-200',
            collapsed ? 'mx-auto w-10 justify-center' : 'gap-3 px-2',
            route.path === `/board/${board.id}` ? 'bg-brand-50 font-medium text-brand-700' : 'text-muted hover:bg-surface-2 hover:text-ink',
          ]"
          @click="navigate"
        >
          <span
            class="grid h-7 w-7 shrink-0 place-items-center rounded-lg font-display text-[12px] font-bold"
            :style="{ backgroundColor: `${board.color ?? '#2f8159'}22`, color: board.color ?? '#2f8159' }"
          >
            {{ (board.title?.[0] ?? 'B').toUpperCase() }}
          </span>
          <span v-if="!collapsed" class="flex-1 truncate text-left">{{ board.title }}</span>
          <span v-if="!collapsed" class="shrink-0 pr-1 text-[10px] font-medium tabular text-faint">
            {{ board.task_count ?? 0 }}
          </span>
        </button>
      </NuxtLink>
    </div>

    <div v-if="collapsed" class="mx-auto my-2 h-px w-6 bg-line" />
    <p v-else class="px-4 pb-1.5 pt-4 text-[11px] font-semibold uppercase tracking-[0.12em] text-faint">
      General
    </p>

    <nav class="space-y-1 px-3">
      <NuxtLink to="/settings" custom v-slot="{ navigate }">
        <button
          :title="collapsed ? 'Settings' : undefined"
          :class="[
            'group relative flex h-11 w-full items-center rounded-2xl text-sm font-medium transition-colors duration-200',
            collapsed ? 'mx-auto w-11 justify-center' : 'gap-3 px-3',
            isActive('/settings') ? 'bg-brand-50 font-semibold text-brand-700' : 'text-muted hover:bg-surface-2 hover:text-ink',
          ]"
          @click="navigate"
        >
          <Settings class="h-5 w-5 shrink-0" />
          <span v-if="!collapsed" class="flex-1 truncate text-left">Settings</span>
        </button>
      </NuxtLink>

      <button
        :class="[
          'group flex h-11 w-full items-center rounded-2xl text-sm font-medium text-muted transition-colors duration-200 hover:bg-surface-2 hover:text-ink',
          collapsed ? 'mx-auto w-11 justify-center' : 'gap-3 px-3',
        ]"
        :title="collapsed ? 'Search & shortcuts' : undefined"
        @click="emit('command')"
      >
        <HelpCircle class="h-5 w-5 shrink-0" />
        <span v-if="!collapsed" class="flex-1 truncate text-left">Help & search</span>
      </button>

      <button
        :class="[
          'group flex h-11 w-full items-center rounded-2xl text-sm font-medium text-muted transition-colors duration-200 hover:bg-priority-urgent/10 hover:text-priority-urgent',
          collapsed ? 'mx-auto w-11 justify-center' : 'gap-3 px-3',
        ]"
        :title="collapsed ? 'Log out' : undefined"
        @click="logout"
      >
        <LogOut class="h-5 w-5 shrink-0" />
        <span v-if="!collapsed" class="flex-1 truncate text-left">Log out</span>
      </button>
    </nav>

    <div v-if="!collapsed" class="px-3 pt-3">
      <button
        class="brand-gradient relative w-full overflow-hidden rounded-2xl p-4 text-left text-white shadow-(--shadow-brand)"
        @click="showComingSoon('AI planning')"
      >
        <div class="absolute -right-6 -top-8 h-20 w-20 rounded-full bg-white/15 blur-xl" />
        <span class="relative grid h-9 w-9 place-items-center rounded-xl bg-white/20 backdrop-blur">
          <Sparkles class="h-4 w-4" />
        </span>
        <p class="relative mt-3 font-display text-sm font-semibold tracking-tight">Plan with AI</p>
        <p class="relative mt-0.5 text-[11px] leading-relaxed text-white/80">
          Turn a goal into a backlog in seconds.
        </p>
      </button>
    </div>

    <div class="mx-3 mt-3 border-t" />
    <div :class="['flex h-16 items-center', collapsed ? 'justify-center px-2' : 'gap-3 px-3.5']">
      <LayoutAppAvatar :name="auth.user.value?.name ?? ''" :id="auth.user.value?.id ?? ''" :src="auth.user.value?.avatar_url" size="sm" />
      <div v-if="!collapsed" class="min-w-0 flex-1">
        <p class="truncate text-sm font-semibold text-ink">{{ auth.user.value?.name }}</p>
        <p class="truncate text-xs text-faint">{{ auth.user.value?.email }}</p>
      </div>
    </div>
  </aside>
</template>
