import type {
  AiBoardSummary,
  AiBreakdownInput,
  AiBreakdownPayload,
  AiGeneratedTaskInput,
  AiGeneratedTasksPayload,
  Board,
  BoardColumn,
  BoardDetailPayload,
  BoardMember,
  BoardTask,
  ColumnCreateInput,
  ColumnPayload,
  ColumnUpdateInput,
  DeletePayload,
  MemberAddInput,
  MemberPayload,
  TaskCreateInput,
  TaskMoveInput,
  TaskPayload,
  TaskUpdateInput,
} from '~/types/board'

function boardDetailError(error: unknown): Error {
  if (error && typeof error === 'object') {
    const candidate = error as { data?: { error?: string }; message?: string }
    return new Error(candidate.data?.error || candidate.message || 'Could not load board')
  }
  return new Error('Could not load board')
}

export function useBoardDetail(boardId: MaybeRefOrGetter<string>) {
  const detail = useState<BoardDetailPayload | null>(`boards:detail:${toValue(boardId)}`, () => null)
  const loading = useState<boolean>(`boards:detail:${toValue(boardId)}:loading`, () => false)
  const loaded = useState<boolean>(`boards:detail:${toValue(boardId)}:loaded`, () => false)
  const error = useState<string | null>(`boards:detail:${toValue(boardId)}:error`, () => null)

  async function refresh(): Promise<BoardDetailPayload> {
    const id = toValue(boardId)
    loading.value = true
    error.value = null

    try {
      const payload = import.meta.server
        ? await useRequestFetch()<BoardDetailPayload>(`/api/boards/${id}`)
        : await $fetch<BoardDetailPayload>(`/api/boards/${id}`)
      detail.value = payload
      loaded.value = true
      return payload
    } catch (err) {
      const normalized = boardDetailError(err)
      error.value = normalized.message
      detail.value = null
      loaded.value = true
      throw normalized
    } finally {
      loading.value = false
    }
  }

  async function loadOnce(): Promise<BoardDetailPayload> {
    if (detail.value && loaded.value) return detail.value
    return refresh()
  }

  function upsertTask(task: BoardTask) {
    if (!detail.value) return
    const index = detail.value.tasks.findIndex((item) => item.id === task.id)
    const tasks = [...detail.value.tasks]
    if (index === -1) tasks.push(task)
    else tasks[index] = task
    detail.value = {
      ...detail.value,
      tasks: tasks.sort((a, b) => a.position - b.position),
    }
  }

  function upsertColumn(column: BoardColumn) {
    if (!detail.value) return
    const index = detail.value.columns.findIndex((item) => item.id === column.id)
    const columns = [...detail.value.columns]
    if (index === -1) columns.push(column)
    else columns[index] = column
    detail.value = {
      ...detail.value,
      columns: columns.sort((a, b) => a.position - b.position),
    }
  }

  function removeColumn(columnId: string) {
    if (!detail.value) return
    detail.value = {
      ...detail.value,
      columns: detail.value.columns.filter((column) => column.id !== columnId),
      tasks: detail.value.tasks.filter((task) => task.column_id !== columnId),
    }
  }

  function removeTask(taskId: string) {
    if (!detail.value) return
    detail.value = {
      ...detail.value,
      tasks: detail.value.tasks.filter((task) => task.id !== taskId),
    }
  }

  function upsertMember(member: BoardMember) {
    if (!detail.value) return
    const members = [...detail.value.members]
    const index = members.findIndex((item) => item.id === member.id)
    if (index === -1) members.push(member)
    else members[index] = { ...members[index], ...member }
    detail.value = {
      ...detail.value,
      members,
    }
  }

  function removeMemberLocal(userId: string) {
    if (!detail.value) return
    detail.value = {
      ...detail.value,
      members: detail.value.members.filter((member) => member.id !== userId),
    }
  }

  function invalidateTaskCaches() {
    useState<boolean>('boards:loaded').value = false
    useState<boolean>('my-tasks:loaded').value = false
    useState<boolean>('calendar:loaded').value = false
  }

  function invalidateWorkspaceCaches() {
    useState<boolean>('workspace:loaded').value = false
    useState<boolean>('boards:loaded').value = false
  }

  function applyTaskCreated(task: BoardTask) {
    upsertTask(task)
    invalidateTaskCaches()
  }

  function applyTaskUpdated(task: BoardTask) {
    upsertTask(task)
    invalidateTaskCaches()
  }

  function applyTaskMoved(task: BoardTask) {
    upsertTask(task)
    invalidateTaskCaches()
  }

  function applyTaskDeleted(payload: { id: string }) {
    removeTask(payload.id)
    invalidateTaskCaches()
  }

  function applyColumnCreated(column: BoardColumn) {
    upsertColumn(column)
  }

  function applyColumnUpdated(column: BoardColumn) {
    upsertColumn(column)
  }

  function applyColumnDeleted(payload: { id: string }) {
    removeColumn(payload.id)
    invalidateTaskCaches()
  }

  function applyBoardUpdated(board: Board) {
    if (!detail.value) return
    detail.value = {
      ...detail.value,
      board: { ...detail.value.board, ...board },
    }
    useState<boolean>('boards:loaded').value = false
  }

  function applyBoardDeleted() {
    detail.value = null
    useState<boolean>('boards:loaded').value = false
  }

  function applyMemberAdded(member: BoardMember) {
    upsertMember(member)
    invalidateWorkspaceCaches()
  }

  function applyMemberRemoved(payload: { id: string }) {
    removeMemberLocal(payload.id)
    invalidateWorkspaceCaches()
  }

  async function addMember(input: MemberAddInput): Promise<BoardMember> {
    const id = toValue(boardId)
    try {
      const payload = await $fetch<MemberPayload>(`/api/boards/${id}/members`, {
        method: 'POST',
        body: input,
      })
      upsertMember(payload.member)
      invalidateWorkspaceCaches()
      return payload.member
    } catch (err) {
      throw boardDetailError(err)
    }
  }

  async function removeMember(userId: string): Promise<DeletePayload> {
    const id = toValue(boardId)
    try {
      const payload = await $fetch<DeletePayload>(`/api/boards/${id}/members/${userId}`, {
        method: 'DELETE',
      })
      removeMemberLocal(userId)
      invalidateWorkspaceCaches()
      return payload
    } catch (err) {
      throw boardDetailError(err)
    }
  }

  async function createTask(input: TaskCreateInput): Promise<BoardTask> {
    const id = toValue(boardId)
    try {
      const payload = await $fetch<TaskPayload>(`/api/boards/${id}/tasks`, {
        method: 'POST',
        body: input,
      })
      upsertTask(payload.task)
      return payload.task
    } catch (err) {
      throw boardDetailError(err)
    }
  }

  async function updateTask(taskId: string, input: TaskUpdateInput): Promise<BoardTask> {
    const id = toValue(boardId)
    try {
      const payload = await $fetch<TaskPayload>(`/api/boards/${id}/tasks/${taskId}`, {
        method: 'PATCH',
        body: input,
      })
      upsertTask(payload.task)
      return payload.task
    } catch (err) {
      throw boardDetailError(err)
    }
  }

  async function moveTask(taskId: string, input: TaskMoveInput): Promise<BoardTask> {
    const id = toValue(boardId)
    const previousDetail = detail.value
      ? {
          ...detail.value,
          tasks: [...detail.value.tasks],
        }
      : null
    const existing = detail.value?.tasks.find((task) => task.id === taskId)

    if (existing) {
      upsertTask({ ...existing, column_id: input.column_id, position: input.position })
    }

    try {
      const payload = await $fetch<TaskPayload>(`/api/boards/${id}/tasks/${taskId}/move`, {
        method: 'PATCH',
        body: input,
      })
      upsertTask(payload.task)
      return payload.task
    } catch (err) {
      if (previousDetail) detail.value = previousDetail
      throw boardDetailError(err)
    }
  }

  async function deleteTask(taskId: string): Promise<DeletePayload> {
    const id = toValue(boardId)
    try {
      const payload = await $fetch<DeletePayload>(`/api/boards/${id}/tasks/${taskId}`, {
        method: 'DELETE',
      })
      removeTask(taskId)
      return payload
    } catch (err) {
      throw boardDetailError(err)
    }
  }

  async function createColumn(input: ColumnCreateInput): Promise<BoardColumn> {
    const id = toValue(boardId)
    try {
      const payload = await $fetch<ColumnPayload>(`/api/boards/${id}/columns`, {
        method: 'POST',
        body: input,
      })
      upsertColumn(payload.column)
      return payload.column
    } catch (err) {
      throw boardDetailError(err)
    }
  }

  async function updateColumn(columnId: string, input: ColumnUpdateInput): Promise<BoardColumn> {
    const id = toValue(boardId)
    const previousDetail = detail.value
      ? {
          ...detail.value,
          columns: [...detail.value.columns],
          tasks: [...detail.value.tasks],
        }
      : null
    const existing = detail.value?.columns.find((column) => column.id === columnId)

    if (existing && input.position !== undefined) {
      upsertColumn({ ...existing, position: input.position })
    }

    try {
      const payload = await $fetch<ColumnPayload>(`/api/boards/${id}/columns/${columnId}`, {
        method: 'PATCH',
        body: input,
      })
      upsertColumn(payload.column)
      return payload.column
    } catch (err) {
      if (previousDetail) detail.value = previousDetail
      throw boardDetailError(err)
    }
  }

  async function deleteColumn(columnId: string): Promise<DeletePayload> {
    const id = toValue(boardId)
    try {
      const payload = await $fetch<DeletePayload>(`/api/boards/${id}/columns/${columnId}`, {
        method: 'DELETE',
      })
      removeColumn(columnId)
      return payload
    } catch (err) {
      throw boardDetailError(err)
    }
  }

  async function generateAiTasks(input: AiGeneratedTaskInput): Promise<AiGeneratedTasksPayload> {
    const id = toValue(boardId)
    try {
      const payload = await $fetch<AiGeneratedTasksPayload>(`/api/boards/${id}/ai/generate-tasks`, {
        method: 'POST',
        body: input,
      })
      if (payload.persisted) {
        ;(payload.tasks as BoardTask[]).forEach(upsertTask)
      }
      return payload
    } catch (err) {
      throw boardDetailError(err)
    }
  }

  async function breakdownTask(input: AiBreakdownInput): Promise<AiBreakdownPayload> {
    const id = toValue(boardId)
    try {
      const payload = await $fetch<AiBreakdownPayload>(`/api/boards/${id}/ai/breakdown`, {
        method: 'POST',
        body: input,
      })
      if (payload.persisted && payload.tasks?.length) {
        payload.tasks.forEach(upsertTask)
        invalidateTaskCaches()
      }
      return payload
    } catch (err) {
      throw boardDetailError(err)
    }
  }

  async function summarizeBoard(): Promise<AiBoardSummary> {
    const id = toValue(boardId)
    try {
      const payload = await $fetch<{ summary: AiBoardSummary }>(`/api/boards/${id}/ai/summary`, {
        method: 'POST',
      })
      return payload.summary
    } catch (err) {
      throw boardDetailError(err)
    }
  }

  return {
    detail: readonly(detail),
    loading: readonly(loading),
    loaded: readonly(loaded),
    error: readonly(error),
    refresh,
    loadOnce,
    applyTaskCreated,
    applyTaskUpdated,
    applyTaskMoved,
    applyTaskDeleted,
    applyColumnCreated,
    applyColumnUpdated,
    applyColumnDeleted,
    applyBoardUpdated,
    applyBoardDeleted,
    applyMemberAdded,
    applyMemberRemoved,
    addMember,
    removeMember,
    createTask,
    updateTask,
    moveTask,
    deleteTask,
    createColumn,
    updateColumn,
    deleteColumn,
    generateAiTasks,
    breakdownTask,
    summarizeBoard,
  }
}
