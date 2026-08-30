import api from './client'
import type {
  AIGenerateInput,
  AIBreakdownInput,
  AIGenerateResponse,
  AISubtask,
  AISummary,
} from '@/types'

export const aiApi = {
  generateTasks: (boardId: string, data: AIGenerateInput): Promise<AIGenerateResponse> =>
    api.post(`/boards/${boardId}/ai/generate-tasks`, data).then((r) => r.data),

  breakdown: (boardId: string, data: AIBreakdownInput): Promise<AISubtask[]> =>
    api.post(`/boards/${boardId}/ai/breakdown`, data).then((r) => r.data.subtasks),

  summary: (boardId: string): Promise<AISummary> =>
    api.post(`/boards/${boardId}/ai/summary`).then((r) => r.data.summary),
}
