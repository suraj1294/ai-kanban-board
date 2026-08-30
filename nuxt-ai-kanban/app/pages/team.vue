<script setup lang="ts">
import { Crown, Search, Users } from '@lucide/vue'
import { toast } from 'vue-sonner'
import type { BoardRole, WorkspaceMember } from '~/types/board'

definePageMeta({
  middleware: 'auth',
  layout: 'app',
  title: 'Team',
  subtitle: 'People across your boards',
})
useHead({ title: 'Team · Flowboard' })

const auth = useAuth()
const workspace = useWorkspace()
const search = ref('')

onMounted(() => {
  workspace.loadOnce().catch(() => toast.error('Could not load team'))
})

const filtered = computed(() => {
  const q = search.value.trim().toLowerCase()
  const sorted = [...workspace.members.value].sort((a, b) => (a.name || '').localeCompare(b.name || ''))
  if (!q) return sorted
  return sorted.filter((member) => member.name?.toLowerCase().includes(q) || member.email?.toLowerCase().includes(q))
})

const owners = computed(() => workspace.members.value.filter((member) => member.role === 'owner').length)

function roleTone(role?: BoardRole) {
  if (role === 'owner') return 'bg-brand-50 text-brand-700'
  if (role === 'admin') return 'bg-[#FBF1E2] text-[#c28a3a]'
  return 'bg-surface-2 text-muted'
}

function boardCountLabel(member: { boards?: readonly string[] }) {
  const count = member.boards?.length || 0
  return `${count} ${count === 1 ? 'board' : 'boards'}`
}

async function refreshTeam() {
  try {
    await workspace.refresh()
    toast.success('Team refreshed')
  } catch (error) {
    toast.error(error instanceof Error ? error.message : 'Could not load team')
  }
}
</script>

<template>
  <div class="mx-auto max-w-[1600px]">
    <div class="mb-6 flex flex-wrap items-center gap-3">
      <div class="flex items-center gap-2">
        <span class="rounded-full bg-surface-2 px-3 py-1 text-xs font-medium tabular text-muted">
          {{ workspace.members.value.length }} {{ workspace.members.value.length === 1 ? 'person' : 'people' }}
        </span>
        <span v-if="owners > 0" class="rounded-full bg-surface-2 px-3 py-1 text-xs font-medium tabular text-muted">
          {{ owners }} {{ owners === 1 ? 'owner' : 'owners' }}
        </span>
      </div>

      <div class="relative ml-auto">
        <Search class="pointer-events-none absolute left-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-faint" />
        <input
          v-model="search"
          placeholder="Search people"
          class="h-9 w-56 rounded-full border border-line bg-surface pl-9 pr-4 text-xs shadow-(--shadow-card) outline-none transition-all duration-200 focus:border-brand-500/50 focus:ring-2 focus:ring-brand-500/15"
        >
      </div>
    </div>

    <div v-if="workspace.error.value" class="mb-6 rounded-2xl border border-priority-urgent/20 bg-priority-urgent/5 p-6 text-center">
      <p class="text-sm font-medium text-priority-urgent">Failed to load team</p>
      <p class="mt-1 text-xs text-muted">{{ workspace.error.value }}</p>
      <button class="mt-3 text-sm font-semibold text-brand-600 hover:text-brand-500" @click="refreshTeam">
        Try again
      </button>
    </div>

    <div v-if="workspace.loading.value && !workspace.loaded.value" class="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      <div v-for="i in 8" :key="i" class="skeleton h-44 rounded-3xl" />
    </div>

    <div v-else-if="workspace.members.value.length === 0" class="card flex flex-col items-center justify-center gap-3 rounded-3xl py-20 text-center">
      <div class="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-50 text-brand-500">
        <Users class="h-7 w-7" />
      </div>
      <div>
        <h3 class="font-display text-lg font-semibold tracking-tight">No teammates yet</h3>
        <p class="mt-1.5 max-w-sm text-sm leading-relaxed text-muted">
          Invite people to a board and they’ll appear here.
        </p>
      </div>
    </div>

    <div v-else class="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      <div
        v-for="member in filtered"
        :key="member.id"
        class="flex flex-col items-center rounded-3xl border border-line bg-surface p-6 text-center shadow-(--shadow-card) transition-shadow duration-300 hover:shadow-(--shadow-soft)"
      >
        <LayoutAppAvatar :name="member.name" :id="member.id" :src="member.avatar_url" size="lg" />

        <p class="mt-3 flex items-center gap-1.5 font-display text-base font-semibold tracking-tight">
          {{ member.name }}
          <span v-if="member.id === auth.user.value?.id" class="text-[11px] font-medium text-faint">(You)</span>
        </p>

        <p class="mt-0.5 max-w-full truncate text-xs text-muted">{{ member.email }}</p>

        <span :class="['mt-3 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium capitalize', roleTone(member.role)]">
          <Crown v-if="member.role === 'owner'" class="h-3 w-3" />
          {{ member.role || 'member' }}
        </span>

        <p class="mt-3 w-full border-t pt-3 text-[11px] text-faint">
          On {{ boardCountLabel(member) }}
        </p>
      </div>
    </div>
  </div>
</template>
