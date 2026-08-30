import api from './client'
import type {
  Board,
  BoardCreateInput,
  BoardDetailResponse,
  Activity,
  Member,
} from '@/types'

export const boardApi = {
  list: (): Promise<Board[]> =>
    api.get('/boards').then((r) => r.data.boards),

  create: (data: BoardCreateInput): Promise<Board> =>
    api.post('/boards', data).then((r) => r.data.board),

  get: (id: string): Promise<BoardDetailResponse> =>
    api.get(`/boards/${id}`).then((r) => r.data),

  update: (id: string, data: Partial<BoardCreateInput>): Promise<Board> =>
    api.patch(`/boards/${id}`, data).then((r) => r.data.board),

  remove: (id: string): Promise<void> =>
    api.delete(`/boards/${id}`).then((r) => r.data),

  activity: (id: string, limit = 30): Promise<Activity[]> =>
    api
      .get(`/boards/${id}/activity`, { params: { limit } })
      .then((r) => r.data.activities),

  addMember: (id: string, data: { email: string }): Promise<Member> =>
    api.post(`/boards/${id}/members`, data).then((r) => r.data.member),

  removeMember: (id: string, userId: string): Promise<void> =>
    api.delete(`/boards/${id}/members/${userId}`).then((r) => r.data),
}
