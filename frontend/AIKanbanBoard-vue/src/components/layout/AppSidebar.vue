<script setup lang="ts">
import { RouterLink, useRouter } from 'vue-router'
import {
  Plus, LayoutDashboard, Zap, CheckSquare, Calendar, Users, Settings,
  ChevronLeft, ChevronRight, HelpCircle, LogOut, Sparkles,
} from '@lucide/vue'
import { useBoardsStore } from '@/stores/boards'
import { useAuthStore } from '@/stores/auth'
import AppAvatar from '@/components/ui/AppAvatar.vue'
import { cn } from '@/utils/constants'

const menuItems = [
  { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/my-tasks', icon: CheckSquare, label: 'My Tasks' },
  { to: '/calendar', icon: Calendar, label: 'Calendar' },
  { to: '/team', icon: Users, label: 'Team' },
]

const props = defineProps<{
  collapsed: boolean
}>()

const emit = defineEmits<{
  toggle: []
  createBoard: []
  command: []
}>()

const SIDEBAR_BASE = 'fixed inset-y-3 left-3 z-40 hidden flex-col overflow-hidden rounded-3xl border border-line bg-surface/90 shadow-soft backdrop-blur-xl transition-all duration-300 ease-spring md:flex'

const boardsStore = useBoardsStore()
const auth = useAuthStore()
const router = useRouter()

async function logout() {
  await auth.logout()
  router.push('/login')
}
</script>

<template>
  <aside
    :class="cn(SIDEBAR_BASE, collapsed ? 'w-18' : 'w-63')"
  >
    <!-- Header -->
    <div class="flex h-16 items-center gap-2.5 px-3.5">
      <div
        class="brand-gradient grid h-10 w-10 shrink-0 place-items-center rounded-2xl shadow-(--shadow-brand)"
      >
        <Zap class="h-5 w-5 fill-white text-white" />
      </div>
      <span
        v-if="!collapsed"
        class="flex-1 truncate font-display text-[17px] font-bold tracking-tight text-ink"
      >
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

    <!-- Expand button (collapsed) -->
    <div v-if="collapsed" class="flex justify-center pb-1">
      <button
        class="grid h-7 w-7 place-items-center rounded-lg text-faint transition-colors hover:bg-surface-2 hover:text-ink"
        title="Expand sidebar"
        @click="emit('toggle')"
      >
        <ChevronRight class="h-4 w-4" />
      </button>
    </div>

    <!-- Menu section -->
    <div v-if="collapsed" class="mx-auto my-2 h-px w-6 bg-line" />
    <p
      v-else
      class="px-4 pb-1.5 pt-4 text-[11px] font-semibold uppercase tracking-[0.12em] text-faint"
    >
      Menu
    </p>
    <nav class="space-y-1 px-3">
      <RouterLink
        v-for="item in menuItems"
        :key="item.to"
        :to="item.to"
        custom
        v-slot="{ isActive, navigate }"
      >
        <button
          :title="collapsed ? item.label : undefined"
          :class="
            cn(
              'group relative flex h-11 w-full items-center rounded-2xl text-sm font-medium transition-colors duration-200',
              collapsed ? 'mx-auto w-11 justify-center' : 'gap-3 px-3',
              isActive
                ? 'bg-brand-50 font-semibold text-brand-700'
                : 'text-muted hover:bg-surface-2 hover:text-ink',
            )
          "
          @click="navigate"
        >
          <span
            v-if="isActive && !collapsed"
            class="absolute left-0 top-1/2 h-5 w-1 -translate-y-1/2 rounded-r-full bg-brand-500"
          />
          <component :is="item.icon" class="h-5 w-5 shrink-0" />
          <span v-if="!collapsed" class="flex-1 truncate text-left">{{ item.label }}</span>
        </button>
      </RouterLink>
    </nav>

    <!-- Boards section -->
    <div
      :class="cn('mt-2 flex h-7 items-center', collapsed ? 'justify-center' : 'justify-between px-4')"
    >
      <span
        v-if="!collapsed"
        class="text-[11px] font-semibold uppercase tracking-[0.12em] text-faint"
      >
        Boards
      </span>
      <button
        class="rounded-md p-1 text-faint transition-colors hover:bg-surface-2 hover:text-brand-600"
        title="New board"
        @click="emit('createBoard')"
      >
        <Plus class="h-4 w-4" />
      </button>
    </div>

    <div class="mt-1 flex-1 space-y-0.5 overflow-y-auto overflow-x-hidden px-3 pb-2 no-scrollbar">
      <!-- Loading skeletons -->
      <template v-if="boardsStore.loading">
        <div
          v-for="i in 4"
          :key="i"
          :class="cn('flex h-10 items-center gap-3', collapsed ? 'justify-center' : 'px-1')"
        >
          <div class="skeleton h-7 w-7 shrink-0 rounded-lg" />
          <div v-if="!collapsed" class="skeleton h-3 flex-1 rounded" />
        </div>
      </template>

      <!-- Empty state -->
      <p v-else-if="!boardsStore.boards.length && !collapsed" class="px-3 py-2 text-xs text-faint">
        No boards yet
      </p>

      <!-- Board list -->
      <RouterLink
        v-for="b in boardsStore.boards"
        :key="b.id"
        :to="`/board/${b.id}`"
        custom
        v-slot="{ isActive, navigate }"
      >
        <button
          :title="b.title"
          :class="
            cn(
              'flex h-10 w-full items-center rounded-2xl text-sm transition-colors duration-200',
              collapsed ? 'mx-auto w-10 justify-center' : 'gap-3 px-2',
              isActive
                ? 'bg-brand-50 font-medium text-brand-700'
                : 'text-muted hover:bg-surface-2 hover:text-ink',
            )
          "
          @click="navigate"
        >
          <span
            class="grid h-7 w-7 shrink-0 place-items-center rounded-lg font-display text-[12px] font-bold"
            :style="{ backgroundColor: `${b.color ?? '#2f8159'}22`, color: b.color ?? '#2f8159' }"
          >
            {{ (b.title?.[0] ?? 'B').toUpperCase() }}
          </span>
          <span v-if="!collapsed" class="flex-1 truncate text-left">{{ b.title }}</span>
          <span
            v-if="!collapsed"
            class="shrink-0 pr-1 text-[10px] font-medium tabular text-faint"
          >
            {{ b.task_count }}
          </span>
        </button>
      </RouterLink>
    </div>

    <!-- General section -->
    <div v-if="collapsed" class="mx-auto my-2 h-px w-6 bg-line" />
    <p
      v-else
      class="px-4 pb-1.5 pt-4 text-[11px] font-semibold uppercase tracking-[0.12em] text-faint"
    >
      General
    </p>
    <nav class="space-y-1 px-3">
      <RouterLink to="/settings" custom v-slot="{ isActive, navigate }">
        <button
          :title="collapsed ? 'Settings' : undefined"
          :class="
            cn(
              'group relative flex h-11 w-full items-center rounded-2xl text-sm font-medium transition-colors duration-200',
              collapsed ? 'mx-auto w-11 justify-center' : 'gap-3 px-3',
              isActive
                ? 'bg-brand-50 font-semibold text-brand-700'
                : 'text-muted hover:bg-surface-2 hover:text-ink',
            )
          "
          @click="navigate"
        >
          <Settings class="h-5 w-5 shrink-0" />
          <span v-if="!collapsed" class="flex-1 truncate text-left">Settings</span>
        </button>
      </RouterLink>

      <button
        :class="
          cn(
            'group flex h-11 w-full items-center rounded-2xl text-sm font-medium text-muted transition-colors duration-200 hover:bg-surface-2 hover:text-ink',
            collapsed ? 'mx-auto w-11 justify-center' : 'gap-3 px-3',
          )
        "
        :title="collapsed ? 'Search & shortcuts' : undefined"
        @click="emit('command')"
      >
        <HelpCircle class="h-5 w-5 shrink-0" />
        <span v-if="!collapsed" class="flex-1 truncate text-left">Help & search</span>
      </button>

      <button
        :class="
          cn(
            'group flex h-11 w-full items-center rounded-2xl text-sm font-medium text-muted transition-colors duration-200 hover:bg-priority-urgent/10 hover:text-priority-urgent',
            collapsed ? 'mx-auto w-11 justify-center' : 'gap-3 px-3',
          )
        "
        :title="collapsed ? 'Log out' : undefined"
        @click="logout"
      >
        <LogOut class="h-5 w-5 shrink-0" />
        <span v-if="!collapsed" class="flex-1 truncate text-left">Log out</span>
      </button>
    </nav>

    <!-- Promo (expanded only) -->
    <div v-if="!collapsed" class="px-3 pt-3">
      <button
        class="brand-gradient relative w-full overflow-hidden rounded-2xl p-4 text-left text-white shadow-(--shadow-brand)"
        @click="emit('createBoard')"
      >
        <div class="absolute -right-6 -top-8 h-20 w-20 rounded-full bg-white/15 blur-xl" />
        <span
          class="relative grid h-9 w-9 place-items-center rounded-xl bg-white/20 backdrop-blur"
        >
          <Sparkles class="h-4 w-4" />
        </span>
        <p class="relative mt-3 font-display text-sm font-semibold tracking-tight">
          Plan with AI
        </p>
        <p class="relative mt-0.5 text-[11px] leading-relaxed text-white/80">
          Turn a goal into a backlog in seconds.
        </p>
      </button>
    </div>

    <!-- User section -->
    <div class="mx-3 mt-3 border-t" />
    <div
      :class="cn('flex h-16 items-center', collapsed ? 'justify-center px-2' : 'gap-3 px-3.5')"
    >
      <AppAvatar
        :name="auth.user?.name ?? ''"
        :id="auth.user?.id ?? ''"
        :src="auth.user?.avatar_url"
        size="sm"
      />
      <div v-if="!collapsed" class="min-w-0 flex-1">
        <p class="truncate text-sm font-semibold text-ink">{{ auth.user?.name }}</p>
        <p class="truncate text-xs text-faint">{{ auth.user?.email }}</p>
      </div>
    </div>
  </aside>
</template>
