<script setup lang="ts">
import { Crown, Loader2, UserPlus, X } from '@lucide/vue'
import { toast } from 'vue-sonner'
import type { BoardMember, BoardRole } from '~/types/board'

const props = defineProps<{
  open: boolean
  members: readonly BoardMember[]
  canManage?: boolean
  ownerId?: string | null
  actionStatus?: 'idle' | 'saving' | 'removing' | 'error'
  actionMessage?: string
}>()

const emit = defineEmits<{
  close: []
  invite: [input: { email: string; role: BoardRole }]
  remove: [userId: string]
}>()

const email = ref('')
const role = ref<BoardRole>('member')

watch(
  () => props.open,
  (open) => {
    if (open) {
      email.value = ''
      role.value = 'member'
    }
  },
)

function roleTone(value?: BoardRole) {
  if (value === 'owner') return 'bg-brand-50 text-brand-700'
  if (value === 'admin') return 'bg-[#FBF1E2] text-[#c28a3a]'
  return 'bg-surface-2 text-muted'
}

function submitInvite() {
  const value = email.value.trim()
  if (!value) {
    toast.error('Member email is required')
    return
  }
  emit('invite', { email: value, role: role.value })
}
</script>

<template>
  <Teleport to="body">
    <Transition name="modal">
      <div v-if="open" class="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto p-4 sm:p-8">
        <button class="fixed inset-0 bg-ink/35 backdrop-blur-sm" aria-label="Close members modal" @click="emit('close')" />

        <section class="card relative z-10 w-full max-w-lg rounded-3xl p-6 shadow-(--shadow-lift)" aria-labelledby="members-title" role="dialog" aria-modal="true">
          <div class="mb-5 flex items-start justify-between gap-4">
            <div>
              <h2 id="members-title" class="font-display text-lg font-semibold tracking-tight text-ink">Members</h2>
              <p class="mt-1 text-sm text-muted">Invite teammates to collaborate on this board.</p>
            </div>
            <button
              type="button"
              class="-mr-1 -mt-1 grid h-8 w-8 shrink-0 place-items-center rounded-full text-muted transition-colors hover:bg-surface-2 hover:text-ink"
              aria-label="Close members modal"
              @click="emit('close')"
            >
              <X class="h-4 w-4" />
            </button>
          </div>

          <form v-if="canManage" class="mb-5 grid gap-2 sm:grid-cols-[1fr_auto_auto]" @submit.prevent="submitInvite">
            <input
              v-model="email"
              type="email"
              class="input-base rounded-full"
              placeholder="teammate@company.com"
              :disabled="actionStatus === 'saving' || actionStatus === 'removing'"
            >
            <select
              v-model="role"
              class="input-base cursor-pointer rounded-full sm:w-32"
              :disabled="actionStatus === 'saving' || actionStatus === 'removing'"
            >
              <option value="member">Member</option>
              <option value="admin">Admin</option>
            </select>
            <button
              type="submit"
              class="brand-gradient inline-flex h-10 items-center justify-center gap-2 rounded-full px-4 text-sm font-semibold text-white shadow-(--shadow-brand) disabled:pointer-events-none disabled:opacity-60"
              :disabled="actionStatus === 'saving' || actionStatus === 'removing'"
            >
              <Loader2 v-if="actionStatus === 'saving'" class="h-4 w-4 animate-spin" />
              <UserPlus v-else class="h-4 w-4" />
              Invite
            </button>
          </form>

          <p v-if="actionStatus === 'error' && actionMessage" class="mb-4 rounded-2xl border border-priority-urgent/20 bg-priority-urgent/5 px-3 py-2 text-sm text-priority-urgent">
            {{ actionMessage }}
          </p>

          <ul class="space-y-1">
            <li
              v-for="member in props.members"
              :key="member.id"
              class="flex items-center gap-3 rounded-xl px-2 py-2 hover:bg-surface-2"
            >
              <span class="relative inline-flex shrink-0">
                <LayoutAppAvatar :name="member.name" :id="member.id" :src="member.avatar_url" size="sm" />
                <span
                  v-if="member.is_online"
                  class="absolute left-0 top-0 h-2.5 w-2.5 rounded-full border-2 border-surface bg-priority-low shadow-sm"
                  aria-label="Online"
                />
              </span>
              <div class="min-w-0 flex-1">
                <p class="truncate text-sm font-medium text-ink">{{ member.name }}</p>
                <p class="truncate text-xs text-faint">
                  {{ member.email }}
                  <span v-if="member.is_online" class="ml-1 font-medium text-priority-low">· online</span>
                </p>
              </div>
              <span :class="['inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium capitalize', roleTone(member.role)]">
                <Crown v-if="member.role === 'owner' || member.id === ownerId" class="h-3 w-3" />
                {{ member.role || 'member' }}
              </span>
              <button
                v-if="canManage && member.id !== ownerId"
                type="button"
                class="rounded-full p-1.5 text-faint transition-colors hover:bg-elevated hover:text-priority-urgent disabled:pointer-events-none disabled:opacity-50"
                :disabled="actionStatus === 'saving' || actionStatus === 'removing'"
                title="Remove member"
                @click="emit('remove', member.id)"
              >
                <Loader2 v-if="actionStatus === 'removing'" class="h-4 w-4 animate-spin" />
                <X v-else class="h-4 w-4" />
              </button>
            </li>
          </ul>
        </section>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.modal-enter-active,
.modal-leave-active {
  transition: opacity 0.22s var(--ease-spring);
}
.modal-enter-from,
.modal-leave-to {
  opacity: 0;
}
.modal-enter-active section,
.modal-leave-active section {
  transition: all 0.22s var(--ease-spring);
}
.modal-enter-from section,
.modal-leave-to section {
  transform: translateY(8px) scale(0.98);
}
</style>
