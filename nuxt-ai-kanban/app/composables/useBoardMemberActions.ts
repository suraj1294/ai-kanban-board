import { toast } from 'vue-sonner'

type BoardDetailActions = ReturnType<typeof useBoardDetail>

export function useBoardMemberActions(boardState: BoardDetailActions, canManageMembers: MaybeRefOrGetter<boolean>) {
  const memberAction = reactive<{ status: 'idle' | 'saving' | 'removing' | 'error'; message: string }>({
    status: 'idle',
    message: '',
  })

  async function inviteMember(input: { email: string; role: string }) {
    if (!toValue(canManageMembers) || memberAction.status === 'saving' || memberAction.status === 'removing') return
    memberAction.status = 'saving'
    memberAction.message = ''

    try {
      const member = await boardState.addMember(input)
      memberAction.status = 'idle'
      toast.success(`${member.name} added`)
    } catch (error) {
      memberAction.status = 'error'
      memberAction.message = error instanceof Error ? error.message : 'Could not add member'
      toast.error(memberAction.message)
    }
  }

  async function removeMember(userId: string) {
    if (!toValue(canManageMembers) || memberAction.status === 'saving' || memberAction.status === 'removing') return
    memberAction.status = 'removing'
    memberAction.message = ''

    try {
      await boardState.removeMember(userId)
      memberAction.status = 'idle'
      toast.success('Member removed')
    } catch (error) {
      memberAction.status = 'error'
      memberAction.message = error instanceof Error ? error.message : 'Could not remove member'
      toast.error(memberAction.message)
    }
  }

  return {
    memberAction,
    inviteMember,
    removeMember,
  }
}
