import { ref, watch, onUnmounted, type Ref } from 'vue'
import { toast } from 'vue-sonner'
import type { Board, Column, Task, Member, BoardRole, PresenceUser, Priority } from '@/types'
import { boardApi, taskApi, columnApi } from '@/api'
import { connectSocket } from './useSocket'

/**
 * Loads a board and keeps it in sync via Socket.IO. Returns board state plus
 * mutation helpers that update optimistically and persist to the API.
 */
export function useBoard(boardId: string | Ref<string>) {
  const board = ref<Board | null>(null)
  const columns = ref<Column[]>([])
  const tasks = ref<Task[]>([])
  const members = ref<Member[]>([])
  const role = ref<BoardRole>('member')
  const loading = ref(true)
  const error = ref<string | null>(null)
  const presence = ref<PresenceUser[]>([])

  const boardIdRef = typeof boardId === 'string' ? ref(boardId) : boardId

  // ---- optimistic helpers ----

  function upsertTask(task: Task) {
    if (!task?.id) return
    const idx = tasks.value.findIndex((t) => t.id === task.id)
    if (idx === -1) {
      tasks.value = [...tasks.value, task]
    } else {
      const next = [...tasks.value]
      next[idx] = task
      tasks.value = next
    }
  }

  function removeTaskLocal(id: string) {
    tasks.value = tasks.value.filter((t) => t.id !== id)
  }

  // ---- initial load ----

  async function fetchBoard(id: string) {
    loading.value = true
    error.value = null
    try {
      const data = await boardApi.get(id)
      board.value = data.board
      columns.value = data.columns
      tasks.value = data.tasks
      members.value = data.members
      role.value = data.role
    } catch (err: any) {
      error.value = err.message
    } finally {
      loading.value = false
    }
  }

  // ---- socket lifecycle ----

  let socketCleanup: (() => void) | null = null

  function setupSocket(boardId: string) {
    const socket = connectSocket()
    socket.emit('board:join', boardId)

    const onCreated = (t: Task) => upsertTask(t)
    const onUpdated = (t: Task) => upsertTask(t)
    const onMoved = (t: Task) => upsertTask(t)
    const onDeleted = ({ id }: { id: string }) => removeTaskLocal(id)
    const onColCreated = (c: Column) => {
      columns.value = [...columns.value, c].sort((a, b) => a.position - b.position)
    }
    const onColUpdated = (c: Column) => {
      columns.value = columns.value.map((x) => (x.id === c.id ? c : x)).sort((a, b) => a.position - b.position)
    }
    const onColDeleted = ({ id }: { id: string }) => {
      columns.value = columns.value.filter((x) => x.id !== id)
    }
    const onBoardUpdated = (b: Board) => {
      board.value = b
    }
    const onPresenceSync = ({ users }: { users: PresenceUser[] }) => {
      presence.value = users || []
    }
    const onPresenceJoin = ({ user }: { user: PresenceUser }) => {
      if (!presence.value.find((u) => u.id === user.id)) {
        presence.value = [...presence.value, user]
      }
    }
    const onPresenceLeave = ({ user }: { user: PresenceUser }) => {
      presence.value = presence.value.filter((u) => u.id !== user.id)
    }

    socket.on('task:created', onCreated)
    socket.on('task:updated', onUpdated)
    socket.on('task:moved', onMoved)
    socket.on('task:deleted', onDeleted)
    socket.on('column:created', onColCreated)
    socket.on('column:updated', onColUpdated)
    socket.on('column:deleted', onColDeleted)
    socket.on('board:updated', onBoardUpdated)
    socket.on('presence:sync', onPresenceSync)
    socket.on('presence:join', onPresenceJoin)
    socket.on('presence:leave', onPresenceLeave)

    socketCleanup = () => {
      socket.emit('board:leave', boardId)
      socket.off('task:created', onCreated)
      socket.off('task:updated', onUpdated)
      socket.off('task:moved', onMoved)
      socket.off('task:deleted', onDeleted)
      socket.off('column:created', onColCreated)
      socket.off('column:updated', onColUpdated)
      socket.off('column:deleted', onColDeleted)
      socket.off('board:updated', onBoardUpdated)
      socket.off('presence:sync', onPresenceSync)
      socket.off('presence:join', onPresenceJoin)
      socket.off('presence:leave', onPresenceLeave)
      presence.value = []
    }
  }

  // ---- mutations ----

  async function createTask(data: { title: string; description?: string | null; priority?: Priority; due_date?: string | null; assignee_id?: string | null; column_id: string }): Promise<Task> {
    try {
      const task = await taskApi.create(boardIdRef.value, data)
      upsertTask(task)
      return task
    } catch (err: any) {
      toast.error(err.message)
      throw err
    }
  }

  async function updateTask(taskId: string, data: Record<string, any>): Promise<void> {
    const prev = tasks.value.find((t) => t.id === taskId)
    if (prev) upsertTask({ ...prev, ...data }) // optimistic
    try {
      const task = await taskApi.update(boardIdRef.value, taskId, data)
      upsertTask(task)
    } catch (err: any) {
      if (prev) upsertTask(prev) // rollback
      toast.error(err.message)
      throw err
    }
  }

  async function deleteTask(taskId: string): Promise<void> {
    const prev = tasks.value.find((t) => t.id === taskId)
    removeTaskLocal(taskId) // optimistic
    try {
      await taskApi.remove(boardIdRef.value, taskId)
      toast.success('Task deleted')
    } catch (err: any) {
      if (prev) upsertTask(prev) // rollback
      toast.error(err.message)
      throw err
    }
  }

  // Apply a local move immediately, then persist.
  async function moveTask(taskId: string, columnId: string, position: number): Promise<void> {
    const prev = tasks.value.find((t) => t.id === taskId)
    if (!prev) return
    upsertTask({ ...prev, column_id: columnId, position })
    try {
      const task = await taskApi.move(boardIdRef.value, taskId, { column_id: columnId, position })
      upsertTask(task)
    } catch (err: any) {
      if (prev) upsertTask(prev) // rollback
      toast.error(err.message)
    }
  }

  async function addColumn(title: string): Promise<void> {
    try {
      const col = await columnApi.create(boardIdRef.value, { title })
      columns.value = [...columns.value, col].sort((a, b) => a.position - b.position)
    } catch (err: any) {
      toast.error(err.message)
    }
  }

  async function renameColumn(columnId: string, title: string): Promise<void> {
    columns.value = columns.value.map((c) => (c.id === columnId ? { ...c, title } : c))
    try {
      await columnApi.update(boardIdRef.value, columnId, { title })
    } catch (err: any) {
      toast.error(err.message)
    }
  }

  async function deleteColumn(columnId: string): Promise<void> {
    try {
      await columnApi.remove(boardIdRef.value, columnId)
      columns.value = columns.value.filter((c) => c.id !== columnId)
      tasks.value = tasks.value.filter((t) => t.column_id !== columnId)
    } catch (err: any) {
      toast.error(err.message)
    }
  }

  function setMembers(m: Member[]) {
    members.value = m
  }

  // ---- lifecycle ----

  // Watch boardId changes and re-fetch / re-socket
  const stopWatch = watch(
    () => (typeof boardId === 'string' ? boardId : boardId.value),
    (id) => {
      // Cleanup previous socket
      socketCleanup?.()
      socketCleanup = null

      if (id) {
        fetchBoard(id)
        setupSocket(id)
      }
    },
    { immediate: true },
  )

  onUnmounted(() => {
    stopWatch()
    socketCleanup?.()
  })

  return {
    board,
    columns,
    tasks,
    members,
    role,
    loading,
    error,
    presence,
    setMembers,
    createTask,
    updateTask,
    deleteTask,
    moveTask,
    upsertTask,
    addColumn,
    renameColumn,
    deleteColumn,
  }
}
