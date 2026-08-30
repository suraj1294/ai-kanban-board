import type { BoardRole, WorkspaceMember, WorkspacePayload } from '../../app/types/board'
import { queryMany } from './db.service'

interface WorkspaceMemberRow {
  id: string
  name: string
  email: string
  avatar_url: string | null
  role: BoardRole
  joined_at: Date | string
  board_title: string
}

export const workspaceService = {
  async getWorkspace(userId: string): Promise<WorkspacePayload> {
    const rows = await queryMany<WorkspaceMemberRow>(
      `WITH accessible_boards AS (
         SELECT DISTINCT b.id, b.title, b.updated_at
           FROM boards b
           LEFT JOIN board_members bm ON bm.board_id = b.id AND bm.user_id = $1
          WHERE b.owner_id = $1 OR bm.user_id = $1
       )
       SELECT u.id,
              u.name,
              u.email,
              u.avatar_url,
              m.role,
              m.joined_at,
              ab.title AS board_title
         FROM accessible_boards ab
         INNER JOIN board_members m ON m.board_id = ab.id
         INNER JOIN users u ON u.id = m.user_id
        ORDER BY u.name ASC, ab.updated_at DESC`,
      [userId],
    )

    const members = new Map<string, WorkspaceMember>()

    for (const row of rows) {
      const existing = members.get(row.id)
      if (existing) {
        if (!existing.boards.includes(row.board_title)) existing.boards.push(row.board_title)
        if (roleRank(row.role) < roleRank(existing.role)) existing.role = row.role
        continue
      }

      members.set(row.id, {
        id: row.id,
        name: row.name,
        email: row.email,
        avatar_url: row.avatar_url,
        role: row.role,
        joined_at: serializeDate(row.joined_at),
        boards: [row.board_title],
      })
    }

    return { members: [...members.values()] }
  },
}

function roleRank(role: BoardRole): number {
  if (role === 'owner') return 0
  if (role === 'admin') return 1
  return 2
}

function serializeDate(value: Date | string | null | undefined): string | undefined {
  if (!value) return undefined
  return value instanceof Date ? value.toISOString() : value
}
