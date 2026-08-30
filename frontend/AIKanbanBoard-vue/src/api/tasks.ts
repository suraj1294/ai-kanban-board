import api from './client'
import type {
  Task,
  TaskCreateInput,
  TaskUpdateInput,
  TaskMoveInput,
} from '@/types'

export const taskApi = {
  list: (boardId: string, params?: Record<string, string>): Promise<Task[]> =>
    api.get(`/boards/${boardId}/tasks`, { params }).then((r) => r.data.tasks),

  create: (boardId: string, data: TaskCreateInput): Promise<Task> =>
    api.post(`/boards/${boardId}/tasks`, data).then((r) => r.data.task),

  update: (boardId: string, taskId: string, data: TaskUpdateInput): Promise<Task> =>
    api.patch(`/boards/${boardId}/tasks/${taskId}`, data).then((r) => r.data.task),

  move: (boardId: string, taskId: string, data: TaskMoveInput): Promise<Task> =>
    api.patch(`/boards/${boardId}/tasks/${taskId}/move`, data).then((r) => r.data.task),

  remove: (boardId: string, taskId: string): Promise<void> =>
    api.delete(`/boards/${boardId}/tasks/${taskId}`).then((r) => r.data),
}
