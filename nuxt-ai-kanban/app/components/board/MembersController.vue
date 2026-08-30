<script setup lang="ts">
import type { BoardMember, BoardRole } from '~/types/board'

const props = defineProps<{
  boardId: string
  members: readonly BoardMember[]
  ownerId?: string | null
  role?: BoardRole | string
}>()

const appShell = useAppShell()
const boardState = useBoardDetail(() => props.boardId)
const canManageMembers = computed(() => props.role === 'owner' || props.role === 'admin')
const memberActions = useBoardMemberActions(boardState, canManageMembers)
</script>

<template>
  <BoardMembersModal
    :open="appShell.membersOpen.value"
    :members="members"
    :owner-id="ownerId"
    :can-manage="canManageMembers"
    :action-status="memberActions.memberAction.status"
    :action-message="memberActions.memberAction.message"
    @close="appShell.closeMembers"
    @invite="memberActions.inviteMember"
    @remove="memberActions.removeMember"
  />
</template>
