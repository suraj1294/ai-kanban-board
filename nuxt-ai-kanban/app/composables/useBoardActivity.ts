import type { BoardActivity, BoardActivityPayload } from '~/types/board'

function activityError(error: unknown): Error {
  if (error && typeof error === 'object') {
    const candidate = error as { data?: { error?: string }; message?: string }
    return new Error(candidate.data?.error || candidate.message || 'Could not load activity')
  }
  return new Error('Could not load activity')
}

export function useBoardActivity(boardId: MaybeRefOrGetter<string>) {
  const key = computed(() => `board-activity:${toValue(boardId)}`)
  const activities = useState<BoardActivity[]>(`${key.value}:items`, () => [])
  const loading = useState<boolean>(`${key.value}:loading`, () => false)
  const loaded = useState<boolean>(`${key.value}:loaded`, () => false)
  const error = useState<string | null>(`${key.value}:error`, () => null)
  const unreadCount = useState<number>(`${key.value}:unread`, () => 0)

  async function loadActivity(limit = 50): Promise<BoardActivity[]> {
    const id = toValue(boardId)
    if (!id || loading.value) return activities.value

    loading.value = true
    error.value = null

    try {
      const payload = await $fetch<BoardActivityPayload>(`/api/boards/${id}/activity`, {
        query: { limit },
      })
      activities.value = payload.activities
      loaded.value = true
      return activities.value
    } catch (err) {
      const normalized = activityError(err)
      error.value = normalized.message
      loaded.value = true
      throw normalized
    } finally {
      loading.value = false
    }
  }

  function prependActivity(activity: BoardActivity) {
    if (!activity.id) return
    if (activity.board_id !== toValue(boardId)) return

    activities.value = [activity, ...activities.value.filter((item) => item.id !== activity.id)].slice(0, 100)
    loaded.value = true
  }

  function incrementUnread() {
    unreadCount.value += 1
  }

  function markRead() {
    unreadCount.value = 0
  }

  return {
    activities: readonly(activities),
    loading: readonly(loading),
    loaded: readonly(loaded),
    error: readonly(error),
    unreadCount: readonly(unreadCount),
    loadActivity,
    prependActivity,
    incrementUnread,
    markRead,
  }
}
