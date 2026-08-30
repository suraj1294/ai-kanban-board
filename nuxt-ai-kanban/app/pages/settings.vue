<script setup lang="ts">
import {
  CheckSquare,
  Command,
  FolderKanban,
  LogOut,
  Save,
  UserCircle2,
  Zap,
} from '@lucide/vue'
import { toast } from 'vue-sonner'

definePageMeta({
  middleware: 'auth',
  layout: 'app',
  title: 'Settings',
  subtitle: 'Profile and preferences',
})

useHead({ title: 'Settings · Flowboard' })

const auth = useAuth()
const boardsState = useBoards()
const myTasks = useMyTasks()
const calendarTasks = useCalendarTasks()

const form = reactive({
  name: '',
  avatar_url: '',
})
const saving = ref(false)
const message = ref('')
const reduceMotion = ref(false)

const user = computed(() => auth.user.value)
const assignedCount = computed(() => myTasks.tasks.value.length)
const dueCount = computed(() => calendarTasks.tasks.value.length)
const boardCount = computed(() => boardsState.boards.value.length)
const formDirty = computed(() => {
  return form.name.trim() !== (user.value?.name ?? '') || form.avatar_url.trim() !== (user.value?.avatar_url ?? '')
})

watch(
  user,
  (value) => {
    form.name = value?.name ?? ''
    form.avatar_url = value?.avatar_url ?? ''
  },
  { immediate: true },
)

onMounted(() => {
  reduceMotion.value = localStorage.getItem('pref-reduced-motion') === 'true'
  boardsState.loadOnce().catch(() => {})
  myTasks.loadOnce().catch(() => {})
  calendarTasks.loadOnce().catch(() => {})
})

watch(
  reduceMotion,
  (value) => {
    if (!import.meta.client) return
    document.documentElement.dataset.reduceMotion = value ? 'true' : 'false'
    localStorage.setItem('pref-reduced-motion', String(value))
  },
)

async function saveProfile() {
  const name = form.name.trim()
  const avatarUrl = form.avatar_url.trim()

  if (!name) {
    message.value = 'Name is required'
    return
  }

  saving.value = true
  message.value = ''

  try {
    await auth.updateProfile({
      name,
      avatar_url: avatarUrl || null,
    })
    toast.success('Profile updated')
  } catch (error) {
    message.value = error instanceof Error ? error.message : 'Could not update profile'
    toast.error(message.value)
  } finally {
    saving.value = false
  }
}

function resetProfileForm() {
  form.name = user.value?.name ?? ''
  form.avatar_url = user.value?.avatar_url ?? ''
  message.value = ''
}

async function logout() {
  await auth.logout()
  toast.success('Logged out')
  await navigateTo('/login')
}
</script>

<template>
  <div class="mx-auto flex w-full max-w-3xl flex-col gap-5 px-6 py-8 md:px-8">
    <section class="rounded-3xl border border-line bg-surface p-6 shadow-(--shadow-card)">
      <div class="flex flex-wrap items-start gap-5">
        <LayoutAppAvatar
          :name="user?.name ?? ''"
          :id="user?.id ?? ''"
          :src="user?.avatar_url"
          size="md"
          class="scale-150"
        />
        <div class="min-w-0 flex-1 pl-3">
          <p class="text-xs font-bold uppercase tracking-widest text-brand-600">Profile</p>
          <h1 class="mt-1 font-display text-2xl font-bold tracking-tight text-ink">{{ user?.name }}</h1>
          <p class="mt-1 truncate text-sm text-muted">{{ user?.email }}</p>
        </div>
      </div>

      <form class="mt-6 grid gap-4" @submit.prevent="saveProfile">
        <div>
          <label class="text-sm font-semibold text-ink" for="profile-name">Display name</label>
          <input
            id="profile-name"
            v-model="form.name"
            class="mt-2 h-11 w-full rounded-2xl border border-line bg-surface-2 px-4 text-sm outline-none transition-all focus:border-brand-500/50 focus:ring-2 focus:ring-brand-500/15"
            placeholder="Your name"
            :disabled="saving"
          />
        </div>

        <div>
          <label class="text-sm font-semibold text-ink" for="profile-avatar">Avatar URL</label>
          <input
            id="profile-avatar"
            v-model="form.avatar_url"
            class="mt-2 h-11 w-full rounded-2xl border border-line bg-surface-2 px-4 text-sm outline-none transition-all focus:border-brand-500/50 focus:ring-2 focus:ring-brand-500/15"
            placeholder="https://example.com/avatar.png"
            :disabled="saving"
          />
          <p class="mt-1.5 text-xs text-muted">Optional. Leave blank to use generated initials.</p>
        </div>

        <p v-if="message" class="text-sm text-priority-urgent">{{ message }}</p>

        <div class="flex flex-wrap justify-end gap-2">
          <button
            type="button"
            class="rounded-full px-4 py-2 text-sm font-semibold text-muted transition-colors hover:bg-surface-2 hover:text-ink disabled:cursor-not-allowed disabled:opacity-60"
            :disabled="saving || !formDirty"
            @click="resetProfileForm"
          >
            Reset
          </button>
          <button
            type="submit"
            class="inline-flex items-center gap-2 rounded-full bg-brand-600 px-4 py-2 text-sm font-semibold text-white shadow-(--shadow-card) transition-colors hover:bg-brand-500 disabled:cursor-not-allowed disabled:opacity-60"
            :disabled="saving || !formDirty"
          >
            <Save class="h-4 w-4" /> {{ saving ? 'Saving…' : 'Save changes' }}
          </button>
        </div>
      </form>
    </section>

    <section class="rounded-3xl border border-line bg-surface p-6 shadow-(--shadow-card)">
      <h2 class="font-display text-sm font-semibold tracking-tight text-ink">Workspace</h2>
      <p class="mt-1 text-xs text-muted">Your activity at a glance.</p>
      <div class="mt-5 grid gap-3 sm:grid-cols-3">
        <div class="rounded-2xl bg-surface-2/60 p-4">
          <div class="mb-3 flex h-9 w-9 items-center justify-center rounded-xl bg-brand-500/10 text-brand-600">
            <FolderKanban class="h-4 w-4" />
          </div>
          <p class="font-display text-2xl font-semibold tracking-tight tabular text-ink">{{ boardCount }}</p>
          <p class="mt-0.5 text-xs text-muted">Boards</p>
        </div>
        <div class="rounded-2xl bg-surface-2/60 p-4">
          <div class="mb-3 flex h-9 w-9 items-center justify-center rounded-xl bg-priority-medium/10 text-priority-medium">
            <CheckSquare class="h-4 w-4" />
          </div>
          <p class="font-display text-2xl font-semibold tracking-tight tabular text-ink">{{ assignedCount }}</p>
          <p class="mt-0.5 text-xs text-muted">Assigned tasks</p>
        </div>
        <div class="rounded-2xl bg-surface-2/60 p-4">
          <div class="mb-3 flex h-9 w-9 items-center justify-center rounded-xl bg-priority-low/10 text-priority-low">
            <UserCircle2 class="h-4 w-4" />
          </div>
          <p class="font-display text-2xl font-semibold tracking-tight tabular text-ink">{{ dueCount }}</p>
          <p class="mt-0.5 text-xs text-muted">Due-date tasks</p>
        </div>
      </div>
    </section>

    <section class="rounded-3xl border border-line bg-surface p-6 shadow-(--shadow-card)">
      <h2 class="font-display text-sm font-semibold tracking-tight text-ink">Preferences</h2>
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
          :class="['relative h-6 w-11 shrink-0 rounded-full transition-colors duration-200', reduceMotion ? 'bg-brand-500' : 'bg-elevated']"
          @click="reduceMotion = !reduceMotion"
        >
          <span
            :class="['absolute top-0.5 h-5 w-5 rounded-full bg-white shadow-(--shadow-card) transition-transform duration-200', reduceMotion ? 'translate-x-5.5' : 'translate-x-0.5']"
          />
        </button>
      </div>

      <div class="mt-5 flex items-center justify-between gap-4 border-t border-line pt-5">
        <div>
          <p class="text-sm font-medium text-ink">Command menu</p>
          <p class="mt-0.5 text-xs text-muted">Search boards and jump anywhere. Planned for a later stage.</p>
        </div>
        <kbd class="flex items-center gap-0.5 rounded-md bg-surface-2 px-2 py-1 text-[11px] font-semibold text-muted">
          <Command class="h-3 w-3" />K
        </kbd>
      </div>
    </section>

    <section class="rounded-3xl border border-line bg-surface p-6 shadow-(--shadow-card)">
      <h2 class="font-display text-sm font-semibold tracking-tight text-ink">About</h2>
      <div class="mt-5 flex items-center gap-3">
        <div class="brand-gradient flex h-10 w-10 items-center justify-center rounded-2xl shadow-(--shadow-brand)">
          <Zap class="h-5 w-5 fill-white text-white" />
        </div>
        <div>
          <p class="text-sm font-semibold text-ink">Flowboard</p>
          <p class="text-xs text-muted">AI-powered Kanban · Nuxt full-stack migration</p>
        </div>
      </div>
    </section>

    <section class="rounded-3xl border border-line bg-surface p-6 shadow-(--shadow-card)">
      <h2 class="font-display text-sm font-semibold tracking-tight text-ink">Account</h2>
      <p class="mt-1 text-xs text-muted">Manage your session.</p>
      <button
        type="button"
        class="mt-5 inline-flex items-center gap-2 rounded-full bg-priority-urgent px-4 py-2 text-sm font-semibold text-white shadow-(--shadow-card) transition-opacity hover:opacity-90"
        @click="logout"
      >
        <LogOut class="h-4 w-4" /> Sign out
      </button>
    </section>
  </div>
</template>
