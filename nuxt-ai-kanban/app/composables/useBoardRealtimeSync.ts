import type { Board, BoardColumn, BoardTask } from '~/types/board'

interface BoardRealtimeSyncCallbacks {
  onTaskCreated?: (task: BoardTask) => void
  onTaskUpdated?: (task: BoardTask) => void
  onTaskMoved?: (task: BoardTask) => void
  onTaskDeleted?: (payload: { id: string }) => void
  onColumnCreated?: (column: BoardColumn) => void
  onColumnUpdated?: (column: BoardColumn) => void
  onColumnDeleted?: (payload: { id: string }) => void
  onBoardUpdated?: (board: Board) => void
  onBoardDeleted?: (payload: { id?: string }) => void
}

export function useBoardRealtimeSync(boardId: MaybeRefOrGetter<string>, callbacks: BoardRealtimeSyncCallbacks) {
  const realtime = useRealtime()
  const joinedBoardId = ref<string | null>(null)
  const handlersBound = ref(false)

  async function joinBoard(id = toValue(boardId)) {
    if (!id || joinedBoardId.value === id) return
    await bindHandlers()

    const response = await realtime.joinBoard(id)
    if (response.ok) {
      joinedBoardId.value = id
      return response
    }

    if (response.error) {
      console.warn(`[realtime] Could not join board ${id}: ${response.error}`)
    }
  }

  async function leaveBoard(id = joinedBoardId.value || toValue(boardId)) {
    if (!id) return
    unbindHandlers()
    await realtime.leaveBoard(id)
    if (joinedBoardId.value === id) joinedBoardId.value = null
  }

  async function bindHandlers() {
    if (handlersBound.value) return
    const client = await realtime.connect()
    if (!client || handlersBound.value) return

    client.on('task:created', handleTaskCreated)
    client.on('task:updated', handleTaskUpdated)
    client.on('task:moved', handleTaskMoved)
    client.on('task:deleted', handleTaskDeleted)
    client.on('column:created', handleColumnCreated)
    client.on('column:updated', handleColumnUpdated)
    client.on('column:deleted', handleColumnDeleted)
    client.on('board:updated', handleBoardUpdated)
    client.on('board:deleted', handleBoardDeleted)
    handlersBound.value = true
  }

  function unbindHandlers() {
    const client = realtime.socket.value
    if (!client || !handlersBound.value) return

    client.off('task:created', handleTaskCreated)
    client.off('task:updated', handleTaskUpdated)
    client.off('task:moved', handleTaskMoved)
    client.off('task:deleted', handleTaskDeleted)
    client.off('column:created', handleColumnCreated)
    client.off('column:updated', handleColumnUpdated)
    client.off('column:deleted', handleColumnDeleted)
    client.off('board:updated', handleBoardUpdated)
    client.off('board:deleted', handleBoardDeleted)
    handlersBound.value = false
  }


  function isCurrentBoard(id?: string | null) {
    return Boolean(id && id === toValue(boardId))
  }


  function handleTaskCreated(task: BoardTask) {
    if (!isCurrentBoard(task.board_id)) return
    callbacks.onTaskCreated?.(task)
  }

  function handleTaskUpdated(task: BoardTask) {
    if (!isCurrentBoard(task.board_id)) return
    callbacks.onTaskUpdated?.(task)
  }

  function handleTaskMoved(task: BoardTask) {
    if (!isCurrentBoard(task.board_id)) return
    callbacks.onTaskMoved?.(task)
  }

  function handleTaskDeleted(payload: { id: string }) {
    callbacks.onTaskDeleted?.(payload)
  }

  function handleColumnCreated(column: BoardColumn) {
    if (!isCurrentBoard(column.board_id)) return
    callbacks.onColumnCreated?.(column)
  }

  function handleColumnUpdated(column: BoardColumn) {
    if (!isCurrentBoard(column.board_id)) return
    callbacks.onColumnUpdated?.(column)
  }

  function handleColumnDeleted(payload: { id: string }) {
    callbacks.onColumnDeleted?.(payload)
  }

  function handleBoardUpdated(board: Board) {
    if (!isCurrentBoard(board.id)) return
    callbacks.onBoardUpdated?.(board)
  }

  function handleBoardDeleted(payload: { id?: string }) {
    if (payload.id && !isCurrentBoard(payload.id)) return
    callbacks.onBoardDeleted?.(payload)
  }

  return {
    joinedBoardId: readonly(joinedBoardId),
    joinBoard,
    leaveBoard,
    bindHandlers,
    unbindHandlers,
  }
}
