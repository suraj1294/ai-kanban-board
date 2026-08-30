import type { BoardActivity } from '~/types/board'

export function useBoardActivityRealtimeSync(boardId: MaybeRefOrGetter<string>, isOpen: MaybeRefOrGetter<boolean>) {
  const realtime = useRealtime()
  const activityState = useBoardActivity(boardId)
  const handlersBound = ref(false)
  const topbarActivityUnread = useState<number>('board-activity:topbar-unread', () => 0)

  async function bindHandlers() {
    if (handlersBound.value) return
    const client = await realtime.connect()
    if (!client || handlersBound.value) return

    client.on('activity:new', handleActivityNew)
    handlersBound.value = true
  }

  function unbindHandlers() {
    const client = realtime.socket.value
    if (!client || !handlersBound.value) return

    client.off('activity:new', handleActivityNew)
    handlersBound.value = false
  }

  function handleActivityNew(activity: BoardActivity) {
    if (!isCurrentBoard(activity.board_id)) return

    activityState.prependActivity(activity)
    if (toValue(isOpen)) {
      activityState.markRead()
    } else {
      activityState.incrementUnread()
    }
  }

  function isCurrentBoard(id?: string | null) {
    return Boolean(id && id === toValue(boardId))
  }

  watch(
    () => activityState.unreadCount.value,
    (count) => {
      topbarActivityUnread.value = count
    },
    { immediate: true },
  )

  watch(
    () => toValue(isOpen),
    (open) => {
      if (open) activityState.markRead()
    },
  )

  return {
    activityState,
    topbarActivityUnread,
    bindHandlers,
    unbindHandlers,
  }
}
