<script setup lang="ts">
import { ref } from 'vue'
import { toast } from 'vue-sonner'
import { UserPlus, X } from '@lucide/vue'
import { boardApi } from '@/api'
import AppModal from '@/components/ui/AppModal.vue'
import AppButton from '@/components/ui/AppButton.vue'
import { AppInput } from '@/components/ui/AppInput.vue'
import AppAvatar from '@/components/ui/AppAvatar.vue'
import type { Member } from '@/types'

const props = defineProps<{
  open: boolean
  boardId: string
  members: Member[]
  canManage?: boolean
  ownerId?: string
}>()

const emit = defineEmits<{
  close: []
  updateMembers: [members: Member[]]
}>()

const email = ref('')
const loading = ref(false)

async function invite() {
  if (!email.value.trim()) return
  loading.value = true
  try {
    const member = await boardApi.addMember(props.boardId, { email: email.value.trim() })
    const prev = props.members
    const exists = prev.find((m) => m.id === member.id)
    const updated = exists ? prev.map((m) => (m.id === member.id ? { ...m, ...member } : m)) : [...prev, member]
    emit('updateMembers', updated)
    toast.success(`${member.name} added`)
    email.value = ''
  } catch (err: any) {
    toast.error(err.message)
  } finally {
    loading.value = false
  }
}

async function removeMember(userId: string) {
  try {
    await boardApi.removeMember(props.boardId, userId)
    emit('updateMembers', props.members.filter((m) => m.id !== userId))
  } catch (err: any) {
    toast.error(err.message)
  }
}
</script>

<template>
  <AppModal
    :open="open"
    title="Members"
    description="Invite teammates to collaborate in real time."
    @close="emit('close')"
  >
    <form v-if="canManage" class="mb-5 flex gap-2" @submit.prevent="invite">
      <AppInput
        v-model="email"
        placeholder="teammate@company.com"
        type="email"
      />
      <AppButton type="submit" :loading="loading" class="shrink-0">
        <UserPlus class="h-4 w-4" /> Invite
      </AppButton>
    </form>

    <ul class="space-y-1">
      <li
        v-for="m in members"
        :key="m.id"
        class="flex items-center gap-3 rounded-xl px-2 py-2 hover:bg-surface-2"
      >
        <AppAvatar :name="m.name" :id="m.id" :src="m.avatar_url" size="sm" />
        <div class="min-w-0 flex-1">
          <p class="truncate text-sm font-medium">{{ m.name }}</p>
          <p class="truncate text-xs text-faint">{{ m.email }}</p>
        </div>
        <span class="rounded-full bg-surface-2 px-2.5 py-1 text-[11px] font-medium capitalize text-muted">
          {{ m.role }}
        </span>
        <button
          v-if="canManage && m.id !== ownerId"
          class="rounded-full p-1.5 text-faint transition-colors hover:bg-elevated hover:text-priority-urgent"
          @click="removeMember(m.id)"
        >
          <X class="h-4 w-4" />
        </button>
      </li>
    </ul>
  </AppModal>
</template>
