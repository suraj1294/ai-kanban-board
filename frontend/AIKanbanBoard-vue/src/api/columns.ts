import api from './client'
import type { Column } from '@/types'

export const columnApi = {
  create: (boardId: string, data: { title: string; position?: number }): Promise<Column> =>
    api.post(`/boards/${boardId}/columns`, data).then((r) => r.data.column),

  update: (boardId: string, columnId: string, data: { title?: string; position?: number }): Promise<Column> =>
    api.patch(`/boards/${boardId}/columns/${columnId}`, data).then((r) => r.data.column),

  remove: (boardId: string, columnId: string): Promise<void> =>
    api.delete(`/boards/${boardId}/columns/${columnId}`).then((r) => r.data),
}
