<script setup lang="ts">
import { inject, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { Command, FolderKanban, CheckSquare, LogOut, Users, Zap } from '@lucide/vue'
import { useAuthStore } from '@/stores/auth'
import { useBoardsStore } from '@/stores/boards'
import { useWorkspace } from '@/composables/useWorkspace'
import AppTopbar from '@/components/layout/AppTopbar.vue'
import AppButton from '@/components/ui/AppButton.vue'
import AppAvatar from '@/components/ui/AppAvatar.vue'
import { cn } from '@/utils/constants'

const auth = useAuthStore()
const boardsStore = useBoardsStore()
const router = useRouter()
const { tasks, members } = useWorkspace()
const layout = inject<{ openCreateBoard: () => void }>('layout')

const reduceMotion = ref(false)

onMounted(() => {
  reduceMotion.value = localStorage.getItem('pref-reduced-motion') === 'true'
})

watch(
  reduceMotion,
  (value) => {
    document.documentElement.dataset.reduceMotion = value ? 'true' : 'false'
    localStorage.setItem('pref-reduced-motion', String(value))
  },
  { immediate: true },
)

async function logout() {
  await auth.logout()
  router.push('/login')
}
</script>

<template>
  <AppTopbar subtitle="Profile and preferences">
    <template #title>Settings</template>
  </AppTopbar>

  <div class="flex-1 overflow-y-auto">
    <div class="mx-auto max-w-3xl space-y-5 px-6 py-8 md:px-8">
      <section class="rounded-3xl border border-line bg-surface p-6 shadow-(--shadow-card)">
        <h3 class="font-display text-sm font-semibold tracking-tight">Profile</h3>
        <p class="mt-1 text-xs text-muted">How you appear across your workspace.</p>
        <div class="mt-5 flex items-center gap-4">
          <div class="[&_.inline-flex]:h-16 [&_.inline-flex]:w-16 [&_.inline-flex]:text-lg">
            <AppAvatar
              :name="auth.user?.name ?? ''"
              :id="auth.user?.id ?? ''"
              :src="auth.user?.avatar_url"
              size="lg"
            />
          </div>
          <div class="min-w-0">
            <p class="font-display text-lg font-semibold tracking-tight">{{ auth.user?.name }}</p>
            <p class="truncate text-sm text-muted">{{ auth.user?.email }}</p>
          </div>
        </div>
      </section>

      <section class="rounded-3xl border border-line bg-surface p-6 shadow-(--shadow-card)">
        <h3 class="font-display text-sm font-semibold tracking-tight">Workspace</h3>
        <p class="mt-1 text-xs text-muted">Your activity at a glance.</p>
        <div class="mt-5 grid grid-cols-3 gap-3">
          <div class="rounded-2xl bg-surface-2/60 p-4">
            <div class="mb-3 flex h-9 w-9 items-center justify-center rounded-xl" style="background-color: #2f81591a; color: #2f8159;">
              <FolderKanban class="h-4 w-4" />
            </div>
            <p class="font-display text-2xl font-semibold tracking-tight tabular text-ink">{{ boardsStore.boards.length }}</p>
            <p class="mt-0.5 text-xs text-muted">Boards</p>
          </div>
          <div class="rounded-2xl bg-surface-2/60 p-4">
            <div class="mb-3 flex h-9 w-9 items-center justify-center rounded-xl" style="background-color: #0ea5e91a; color: #0ea5e9;">
              <CheckSquare class="h-4 w-4" />
            </div>
            <p class="font-display text-2xl font-semibold tracking-tight tabular text-ink">{{ tasks.length }}</p>
            <p class="mt-0.5 text-xs text-muted">Tasks</p>
          </div>
          <div class="rounded-2xl bg-surface-2/60 p-4">
            <div class="mb-3 flex h-9 w-9 items-center justify-center rounded-xl" style="background-color: #10b9811a; color: #10b981;">
              <Users class="h-4 w-4" />
            </div>
            <p class="font-display text-2xl font-semibold tracking-tight tabular text-ink">{{ members.length }}</p>
            <p class="mt-0.5 text-xs text-muted">People</p>
          </div>
        </div>
      </section>

      <section class="rounded-3xl border border-line bg-surface p-6 shadow-(--shadow-card)">
        <h3 class="font-display text-sm font-semibold tracking-tight">Preferences</h3>
        <p class="mt-1 text-xs text-muted">Saved to this browser.</p>
        <div class="mt-5 flex items-center justify-between gap-4">
          <div>
            <p class="text-sm font-medium text-ink">Reduce motion</p>
            <p class="mt-0.5 text-xs text-muted">Minimize animations and transitions across the app.</p>
          </div>
          <button
            type="button"
            role="switch"
            :aria-checked="reduceMotion"
            :class="cn('relative h-6 w-11 shrink-0 rounded-full transition-colors duration-200', reduceMotion ? 'bg-brand-500' : 'bg-elevated')"
            @click="reduceMotion = !reduceMotion"
          >
            <span
              :class="cn('absolute top-0.5 h-5 w-5 rounded-full bg-white shadow-(--shadow-card) transition-transform duration-200', reduceMotion ? 'translate-x-5.5' : 'translate-x-0.5')"
            />
          </button>
        </div>
        <div class="mt-5 flex items-center justify-between gap-4 border-t pt-5">
          <div>
            <p class="text-sm font-medium text-ink">Command menu</p>
            <p class="mt-0.5 text-xs text-muted">Jump anywhere, search boards, create tasks.</p>
          </div>
          <kbd class="flex items-center gap-0.5 rounded-md bg-surface-2 px-2 py-1 text-[11px] font-semibold text-muted">
            <Command class="h-3 w-3" />K
          </kbd>
        </div>
      </section>

      <section class="rounded-3xl border border-line bg-surface p-6 shadow-(--shadow-card)">
        <h3 class="font-display text-sm font-semibold tracking-tight">About</h3>
        <div class="mt-5 flex items-center gap-3">
          <div class="brand-gradient flex h-10 w-10 items-center justify-center rounded-2xl shadow-(--shadow-brand)">
            <Zap class="h-5 w-5 fill-white text-white" />
          </div>
          <div>
            <p class="text-sm font-semibold text-ink">Flowboard</p>
            <p class="text-xs text-muted">AI-powered Kanban · Light theme</p>
          </div>
        </div>
      </section>

      <section class="rounded-3xl border border-line bg-surface p-6 shadow-(--shadow-card)">
        <h3 class="font-display text-sm font-semibold tracking-tight">Account</h3>
        <p class="mt-1 text-xs text-muted">Manage your session.</p>
        <div class="mt-5">
          <AppButton variant="danger" @click="logout">
            <LogOut class="h-4 w-4" /> Sign out
          </AppButton>
        </div>
      </section>
    </div>
  </div>
</template>
