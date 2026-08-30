import type { Board, BoardCreateInput, BoardPayload, BoardsPayload } from '~/types/board'

function boardError(error: unknown): Error {
  if (error && typeof error === 'object') {
    const candidate = error as { data?: { error?: string }; message?: string }
    return new Error(candidate.data?.error || candidate.message || 'Could not load boards')
  }
  return new Error('Could not load boards')
}

export function useBoards() {
  const boards = useState<Board[]>('boards:list', () => [])
  const loading = useState<boolean>('boards:loading', () => false)
  const loaded = useState<boolean>('boards:loaded', () => false)
  const error = useState<string | null>('boards:error', () => null)

  async function refresh(): Promise<Board[]> {
    loading.value = true
    error.value = null
    try {
      const payload = import.meta.server
        ? await useRequestFetch()<BoardsPayload>('/api/boards')
        : await $fetch<BoardsPayload>('/api/boards')
      boards.value = payload.boards
      loaded.value = true
      return boards.value
    } catch (err) {
      const normalized = boardError(err)
      error.value = normalized.message
      boards.value = []
      loaded.value = true
      throw normalized
    } finally {
      loading.value = false
    }
  }

  async function loadOnce(): Promise<Board[]> {
    if (loaded.value || loading.value) return boards.value
    return refresh()
  }

  async function create(input: BoardCreateInput): Promise<Board> {
    try {
      const payload = await $fetch<BoardPayload>('/api/boards', {
        method: 'POST',
        body: input,
      })
      boards.value = [payload.board, ...boards.value.filter((board) => board.id !== payload.board.id)]
      loaded.value = true
      error.value = null
      return payload.board
    } catch (err) {
      throw boardError(err)
    }
  }

  return {
    boards: readonly(boards),
    loading: readonly(loading),
    loaded: readonly(loaded),
    error: readonly(error),
    refresh,
    loadOnce,
    create,
  }
}
