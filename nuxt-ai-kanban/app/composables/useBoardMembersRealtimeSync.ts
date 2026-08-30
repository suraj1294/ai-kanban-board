import type { BoardMember } from '~/types/board'

interface PresenceUser {
  id?: string
  userId?: string
  name?: string
}

interface BoardMembersRealtimeSyncCallbacks {
  onMemberAdded?: (member: BoardMember) => void
  onMemberRemoved?: (payload: { id: string }) => void
}

export function useBoardMembersRealtimeSync(
  boardId: MaybeRefOrGetter<string>,
  members: MaybeRefOrGetter<readonly BoardMember[]>,
  callbacks: BoardMembersRealtimeSyncCallbacks = {},
) {
  const realtime = useRealtime()
  const handlersBound = ref(false)
  const onlineMemberIds = ref<Set<string>>(new Set())

  const membersWithPresence = computed<BoardMember[]>(() =>
    toValue(members).map((member) => ({
      ...member,
      is_online: onlineMemberIds.value.has(member.id),
    })),
  )

  async function bindHandlers() {
    if (handlersBound.value) return
    const client = await realtime.connect()
    if (!client || handlersBound.value) return

    client.on('member:added', handleMemberAdded)
    client.on('member:removed', handleMemberRemoved)
    client.on('presence:sync', handlePresenceSync)
    client.on('presence:join', handlePresenceJoin)
    client.on('presence:leave', handlePresenceLeave)
    handlersBound.value = true
  }

  function unbindHandlers() {
    const client = realtime.socket.value
    if (!client || !handlersBound.value) return

    client.off('member:added', handleMemberAdded)
    client.off('member:removed', handleMemberRemoved)
    client.off('presence:sync', handlePresenceSync)
    client.off('presence:join', handlePresenceJoin)
    client.off('presence:leave', handlePresenceLeave)
    handlersBound.value = false
  }

  function normalizeUserId(user?: PresenceUser | null) {
    return user?.id || user?.userId || null
  }

  function isPresentUserId(userId: string | null): userId is string {
    return Boolean(userId)
  }

  function setOnlineMembers(userIds: string[]) {
    onlineMemberIds.value = new Set(userIds.filter(Boolean))
  }

  function addOnlineMember(userId: string) {
    if (!userId) return
    onlineMemberIds.value = new Set([...onlineMemberIds.value, userId])
  }

  function removeOnlineMember(userId: string) {
    const next = new Set(onlineMemberIds.value)
    next.delete(userId)
    onlineMemberIds.value = next
  }

  function clearOnlineMembers() {
    onlineMemberIds.value = new Set()
  }

  function isCurrentBoard(id?: string | null) {
    return Boolean(id && id === toValue(boardId))
  }

  function handlePresenceSync(payload: { boardId?: string; users?: PresenceUser[] }) {
    if (!isCurrentBoard(payload.boardId)) return
    setOnlineMembers((payload.users || []).map(normalizeUserId).filter(isPresentUserId))
  }

  function handlePresenceJoin(payload: { boardId?: string; user?: PresenceUser }) {
    const userId = normalizeUserId(payload.user)
    if (!isCurrentBoard(payload.boardId) || !userId) return
    addOnlineMember(userId)
  }

  function handlePresenceLeave(payload: { boardId?: string; user?: PresenceUser }) {
    const userId = normalizeUserId(payload.user)
    if (!isCurrentBoard(payload.boardId) || !userId) return
    removeOnlineMember(userId)
  }

  function handleMemberAdded(member: BoardMember) {
    callbacks.onMemberAdded?.(member)
  }

  function handleMemberRemoved(payload: { id: string }) {
    callbacks.onMemberRemoved?.(payload)
  }

  return {
    onlineMemberIds: readonly(onlineMemberIds),
    membersWithPresence,
    bindHandlers,
    unbindHandlers,
    setOnlineMembers,
    clearOnlineMembers,
  }
}
