import { toast } from 'vue-sonner'
import type { AiTaskSuggestion, BoardTask, TaskPriority } from '~/types/board'

type BoardDetailActions = ReturnType<typeof useBoardDetail>

interface TaskFormInput {
  title: string
  description: string | null
  priority: TaskPriority
  due_date: string | null
  assignee_id: string | null
  column_id?: string
}

export function useBoardTaskActions(boardState: BoardDetailActions) {
  const taskModal = reactive<{ open: boolean; task: BoardTask | null; columnId: string | null }>({
    open: false,
    task: null,
    columnId: null,
  })
  const taskAction = reactive<{ status: 'idle' | 'saving' | 'deleting' | 'error'; message: string }>({
    status: 'idle',
    message: '',
  })
  const aiBreakdown = reactive<{ status: 'idle' | 'loading' | 'error'; message: string; subtasks: AiTaskSuggestion[] }>({
    status: 'idle',
    message: '',
    subtasks: [],
  })

  function openCreateTask(columnId: string) {
    taskAction.status = 'idle'
    taskAction.message = ''
    taskModal.open = true
    taskModal.task = null
    taskModal.columnId = columnId
  }

  function openEditTask(task: BoardTask) {
    taskAction.status = 'idle'
    taskAction.message = ''
    taskModal.open = true
    taskModal.task = task
    taskModal.columnId = task.column_id
  }

  function closeTaskModal() {
    if (taskAction.status === 'saving' || taskAction.status === 'deleting') return
    taskModal.open = false
    taskModal.task = null
    taskModal.columnId = null
    taskAction.status = 'idle'
    taskAction.message = ''
    aiBreakdown.status = 'idle'
    aiBreakdown.message = ''
    aiBreakdown.subtasks = []
  }

  async function saveTask(input: TaskFormInput) {
    taskAction.status = 'saving'
    taskAction.message = ''

    try {
      if (taskModal.task) {
        await boardState.updateTask(taskModal.task.id, input)
        toast.success('Task updated')
      } else {
        if (!input.column_id) throw new Error('Column is required')
        await boardState.createTask({ ...input, column_id: input.column_id })
        toast.success('Task created')
      }
      taskAction.status = 'idle'
      closeTaskModal()
    } catch (error) {
      taskAction.status = 'error'
      taskAction.message = error instanceof Error ? error.message : 'Could not save task'
      toast.error(taskAction.message)
    }
  }

  async function deleteTask(taskId: string) {
    taskAction.status = 'deleting'
    taskAction.message = ''

    try {
      await boardState.deleteTask(taskId)
      toast.success('Task deleted')
      taskAction.status = 'idle'
      closeTaskModal()
    } catch (error) {
      taskAction.status = 'error'
      taskAction.message = error instanceof Error ? error.message : 'Could not delete task'
      toast.error(taskAction.message)
    }
  }

  async function breakdownTask(taskId: string) {
    aiBreakdown.status = 'loading'
    aiBreakdown.message = ''
    aiBreakdown.subtasks = []

    try {
      const payload = await boardState.breakdownTask({ taskId })
      const createdCount = payload.tasks?.length || payload.subtasks.length
      aiBreakdown.status = 'idle'
      toast.success(`Added ${createdCount} tasks`)
      closeTaskModal()
    } catch (error) {
      aiBreakdown.status = 'error'
      aiBreakdown.message = error instanceof Error ? error.message : 'Could not break down task'
      toast.error(aiBreakdown.message)
    }
  }

  return {
    taskModal,
    taskAction,
    aiBreakdown,
    openCreateTask,
    openEditTask,
    closeTaskModal,
    saveTask,
    deleteTask,
    breakdownTask,
  }
}
