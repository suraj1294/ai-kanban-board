<script setup lang="ts">
import { computed, ref } from 'vue'
import { Crown, Search, Users } from '@lucide/vue'
import { useWorkspace } from '@/composables/useWorkspace'
import { useAuthStore } from '@/stores/auth'
import AppTopbar from '@/components/layout/AppTopbar.vue'
import AppAvatar from '@/components/ui/AppAvatar.vue'
import { cn } from '@/utils/constants'
import type { BoardRole, Member } from '@/types'

const auth = useAuthStore()
const { members, loading } = useWorkspace()
const search = ref('')

function roleTone(role?: BoardRole) {
  return role === 'owner'
    ? 'bg-brand-50 text-brand-700'
    : role === 'admin'
      ? 'bg-[#FBF1E2] text-[#c28a3a]'
      : 'bg-surface-2 text-muted'
}

const filtered = computed(() => {
  const q = search.value.trim().toLowerCase()
  const sorted = [...members.value].sort((a, b) => (a.name || '').localeCompare(b.name || ''))
  if (!q) return sorted
  return sorted.filter(
    (member) =>
      member.name?.toLowerCase().includes(q) || member.email?.toLowerCase().includes(q),
  )
})

const owners = computed(() => members.value.filter((member) => member.role === 'owner').length)

const boardCountLabel = (member: Member) => {
  const count = member.boards?.length || 0
  return `${count} ${count === 1 ? 'board' : 'boards'}`
}
</script>

<template>
  <AppTopbar subtitle="People across your boards">
    <template #title>Team</template>
  </AppTopbar>

  <div class="flex-1 overflow-y-auto">
    <div class="mx-auto max-w-[1600px] px-6 py-8 md:px-8">
      <div class="mb-6 flex flex-wrap items-center gap-3">
        <div class="flex items-center gap-2">
          <span class="rounded-full bg-surface-2 px-3 py-1 text-xs font-medium tabular text-muted">
            {{ members.length }} {{ members.length === 1 ? 'person' : 'people' }}
          </span>
          <span
            v-if="owners > 0"
            class="rounded-full bg-surface-2 px-3 py-1 text-xs font-medium tabular text-muted"
          >
            {{ owners }} {{ owners === 1 ? 'owner' : 'owners' }}
          </span>
        </div>

        <div class="relative ml-auto">
          <Search class="pointer-events-none absolute left-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-faint" />
          <input
            v-model="search"
            placeholder="Search people"
            class="h-9 w-56 rounded-full border border-line bg-surface pl-9 pr-4 text-xs shadow-(--shadow-card) outline-none transition-all duration-200 focus:border-brand-500/50 focus:ring-2 focus:ring-brand-500/15"
          />
        </div>
      </div>

      <div v-if="loading" class="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        <div v-for="i in 8" :key="i" class="skeleton h-44 rounded-3xl" />
      </div>

      <div
        v-else-if="members.length === 0"
        class="card flex flex-col items-center justify-center gap-3 rounded-3xl py-20 text-center"
      >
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
          <div class="[&_.inline-flex]:h-16 [&_.inline-flex]:w-16 [&_.inline-flex]:text-lg">
            <AppAvatar :name="member.name" :id="member.id" :src="member.avatar_url" size="lg" />
          </div>

          <p class="mt-3 flex items-center gap-1.5 font-display text-base font-semibold tracking-tight">
            {{ member.name }}
            <span v-if="member.id === auth.user?.id" class="text-[11px] font-medium text-faint">(You)</span>
          </p>

          <p class="mt-0.5 max-w-full truncate text-xs text-muted">{{ member.email }}</p>

          <span
            :class="cn('mt-3 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium capitalize', roleTone(member.role))"
          >
            <Crown v-if="member.role === 'owner'" class="h-3 w-3" />
            {{ member.role || 'member' }}
          </span>

          <p class="mt-3 w-full border-t pt-3 text-[11px] text-faint">
            On {{ boardCountLabel(member) }}
          </p>
        </div>
      </div>
    </div>
  </div>
</template>
