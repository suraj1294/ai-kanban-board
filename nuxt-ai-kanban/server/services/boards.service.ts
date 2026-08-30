import type {
  Board,
  BoardActivity,
  BoardActivityPayload,
  BoardColumn,
  BoardCreateInput,
  BoardDetailPayload,
  BoardMember,
  BoardPayload,
  BoardRole,
  MemberAddInput,
  MemberPayload,
  BoardsPayload,
  BoardTask,
} from '../../app/types/board'
import { ApiError } from '../utils/api-error'
import { queryMany, queryOne, withTransaction } from './db.service'
import { realtimeService } from '../realtime/realtime.service'

const DEFAULT_COLUMNS = ['Todo', 'In Progress', 'Review', 'Done'] as const

interface BoardRow {
  id: string
  title: string
  description: string | null
  color: string | null
  owner_id: string
  created_at: Date | string
  updated_at: Date | string
  is_owner?: boolean
  task_count?: string | number
  member_count?: string | number
}

interface BoardAccessRow {
  id: string
  owner_id: string
  role: BoardRole
}

interface ColumnRow {
  id: string
  board_id: string
  title: string
  position: string | number
  created_at: Date | string
}

interface TaskRow {
  id: string
  board_id: string
  column_id: string
  title: string
  description: string | null
  priority: string
  due_date: Date | string | null
  assignee_id: string | null
  assignee_name: string | null
  assignee_email: string | null
  assignee_avatar: string | null
  position: string | number
  created_by: string | null
  created_at: Date | string
  updated_at: Date | string
}

interface MemberRow {
  id: string
  name: string
  email: string
  avatar_url: string | null
  role: 'owner' | 'admin' | 'member'
  joined_at: Date | string
}

interface ActivityRow {
  id: string
  board_id: string
  user_id: string | null
  action: string
  message: string | null
  metadata: Record<string, unknown> | string | null
  created_at: Date | string
  user_name: string | null
  user_avatar: string | null
}

export const boardsService = {
  async listBoards(userId: string): Promise<BoardsPayload> {
    const rows = await queryMany<BoardRow>(
      `SELECT b.*,
              b.owner_id = $1 AS is_owner,
              (SELECT COUNT(*) FROM tasks t WHERE t.board_id = b.id) AS task_count,
              (SELECT COUNT(*) FROM board_members m WHERE m.board_id = b.id) AS member_count
         FROM boards b
         LEFT JOIN board_members mm ON mm.board_id = b.id AND mm.user_id = $1
        WHERE b.owner_id = $1 OR mm.user_id = $1
        ORDER BY b.updated_at DESC`,
      [userId],
    )

    return { boards: rows.map(toBoard) }
  },

  async getBoard(userId: string, boardId: string): Promise<BoardDetailPayload> {
    const access = await getBoardAccess(userId, boardId)

    if (!access) throw new ApiError(404, 'Board not found')

    const [boardRows, columns, tasks, members] = await Promise.all([
      queryMany<BoardRow>('SELECT * FROM boards WHERE id = $1', [boardId]),
      queryMany<ColumnRow>('SELECT * FROM columns WHERE board_id = $1 ORDER BY position ASC', [boardId]),
      queryMany<TaskRow>(
        `SELECT t.*,
                a.name AS assignee_name, a.email AS assignee_email, a.avatar_url AS assignee_avatar
           FROM tasks t
           LEFT JOIN users a ON a.id = t.assignee_id
          WHERE t.board_id = $1
          ORDER BY t.position ASC`,
        [boardId],
      ),
      queryMany<MemberRow>(
        `SELECT u.id, u.name, u.email, u.avatar_url, m.role, m.joined_at
           FROM board_members m
           JOIN users u ON u.id = m.user_id
          WHERE m.board_id = $1
          ORDER BY m.joined_at ASC`,
        [boardId],
      ),
    ])

    const board = boardRows[0]
    if (!board) throw new ApiError(404, 'Board not found')

    return {
      board: toBoard(board),
      columns: columns.map(toColumn),
      tasks: tasks.map(toTask),
      members: members.map(toMember),
      role: access.role,
    }
  },

  async getActivity(userId: string, boardId: string, limitInput?: number): Promise<BoardActivityPayload> {
    const access = await getBoardAccess(userId, boardId)
    if (!access) throw new ApiError(404, 'Board not found')

    const limit = Math.min(Math.max(Number(limitInput) || 30, 1), 100)
    const rows = await queryMany<ActivityRow>(
      `SELECT act.*, u.name AS user_name, u.avatar_url AS user_avatar
         FROM activities act
         LEFT JOIN users u ON u.id = act.user_id
        WHERE act.board_id = $1
        ORDER BY act.created_at DESC
        LIMIT $2`,
      [boardId, limit],
    )

    return { activities: rows.map(toActivity) }
  },

  async addMember(userId: string, boardId: string, input: MemberAddInput): Promise<MemberPayload> {
    const access = await getBoardAccess(userId, boardId)
    if (!access) throw new ApiError(404, 'Board not found')
    if (access.role !== 'owner' && access.role !== 'admin') {
      throw new ApiError(403, 'Only owners or admins can add members')
    }

    const email = (input.email || '').trim().toLowerCase()
    const role: BoardRole = input.role === 'admin' ? 'admin' : 'member'
    if (!email) throw new ApiError(400, 'Member email is required')

    const user = await queryOne<{ id: string; name: string; email: string; avatar_url: string | null }>(
      'SELECT id, name, email, avatar_url FROM users WHERE email = $1',
      [email],
    )
    if (!user) throw new ApiError(404, 'No user found with that email')

    const member = await withTransaction(async (client) => {
      await client.query(
        `INSERT INTO board_members (board_id, user_id, role)
         VALUES ($1, $2, $3)
         ON CONFLICT (board_id, user_id) DO UPDATE SET role = EXCLUDED.role`,
        [boardId, user.id, role],
      )

      const result = await client.query<MemberRow>(
        `SELECT u.id, u.name, u.email, u.avatar_url, m.role, m.joined_at
           FROM board_members m
           JOIN users u ON u.id = m.user_id
          WHERE m.board_id = $1 AND m.user_id = $2`,
        [boardId, user.id],
      )
      const row = result.rows[0]
      if (!row) throw new ApiError(500, 'Failed to add member')
      return row
    })

    const payload = toMember(member)
    realtimeService.emitToBoard(boardId, 'member:added', payload)
    await realtimeService.logActivity({
      boardId,
      userId,
      action: 'member.added',
      message: `Added ${payload.name} as ${payload.role}`,
      metadata: { userId: payload.id, role: payload.role },
    })
    return { member: payload }
  },

  async removeMember(userId: string, boardId: string, targetUserId: string): Promise<{ success: boolean }> {
    const access = await getBoardAccess(userId, boardId)
    if (!access) throw new ApiError(404, 'Board not found')
    if (access.role !== 'owner' && access.role !== 'admin') {
      throw new ApiError(403, 'Only owners or admins can remove members')
    }
    if (targetUserId === access.owner_id) throw new ApiError(400, 'Cannot remove the board owner')

    const targetUser = await queryOne<{ name: string }>('SELECT name FROM users WHERE id = $1', [targetUserId])
    await queryMany('DELETE FROM board_members WHERE board_id = $1 AND user_id = $2', [boardId, targetUserId])
    realtimeService.emitToBoard(boardId, 'member:removed', { id: targetUserId })
    await realtimeService.logActivity({
      boardId,
      userId,
      action: 'member.removed',
      message: `Removed ${targetUser?.name || 'a member'}`,
      metadata: { userId: targetUserId },
    })
    return { success: true }
  },

  async createBoard(userId: string, input: BoardCreateInput): Promise<BoardPayload> {
    const title = (input.title || '').trim()
    const description = input.description?.trim() || null
    const color = input.color || '#2f8159'

    if (!title) throw new ApiError(400, 'Board title is required')

    const board = await withTransaction(async (client) => {
      const boardResult = await client.query<BoardRow>(
        `INSERT INTO boards (title, description, color, owner_id)
         VALUES ($1, $2, $3, $4)
         RETURNING *, true AS is_owner, 0 AS task_count, 1 AS member_count`,
        [title, description, color, userId],
      )
      const created = boardResult.rows[0]
      if (!created) throw new ApiError(500, 'Failed to create board')

      await client.query(
        `INSERT INTO board_members (board_id, user_id, role)
         VALUES ($1, $2, 'owner')`,
        [created.id, userId],
      )

      for (let index = 0; index < DEFAULT_COLUMNS.length; index += 1) {
        await client.query(
          `INSERT INTO columns (board_id, title, position)
           VALUES ($1, $2, $3)`,
          [created.id, DEFAULT_COLUMNS[index], (index + 1) * 1000],
        )
      }

      return created
    })

    return { board: toBoard(board) }
  },
}

async function getBoardAccess(userId: string, boardId: string): Promise<BoardAccessRow | null> {
  return queryOne<BoardAccessRow>(
    `SELECT b.id,
            b.owner_id,
            CASE WHEN b.owner_id = $1 THEN 'owner' ELSE bm.role END AS role
       FROM boards b
       LEFT JOIN board_members bm ON bm.board_id = b.id AND bm.user_id = $1
      WHERE b.id = $2
        AND (b.owner_id = $1 OR bm.user_id = $1)`,
    [userId, boardId],
  )
}

function toBoard(row: BoardRow): Board {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    color: row.color,
    owner_id: row.owner_id,
    created_at: serializeDate(row.created_at),
    updated_at: serializeDate(row.updated_at),
    is_owner: row.is_owner,
    task_count: row.task_count === undefined ? undefined : Number(row.task_count || 0),
    member_count: row.member_count === undefined ? undefined : Number(row.member_count || 0),
  }
}

function toColumn(row: ColumnRow): BoardColumn {
  return {
    id: row.id,
    board_id: row.board_id,
    title: row.title,
    position: Number(row.position),
    created_at: serializeDate(row.created_at),
  }
}

function toTask(row: TaskRow): BoardTask {
  return {
    id: row.id,
    board_id: row.board_id,
    column_id: row.column_id,
    title: row.title,
    description: row.description,
    priority: row.priority,
    due_date: serializeDate(row.due_date),
    assignee_id: row.assignee_id,
    assignee_name: row.assignee_name,
    assignee_email: row.assignee_email,
    assignee_avatar: row.assignee_avatar,
    position: Number(row.position),
    created_by: row.created_by,
    created_at: serializeDate(row.created_at),
    updated_at: serializeDate(row.updated_at),
  }
}

function toMember(row: MemberRow): BoardMember {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    avatar_url: row.avatar_url,
    role: row.role,
    joined_at: serializeDate(row.joined_at),
  }
}

function toActivity(row: ActivityRow): BoardActivity {
  return {
    id: row.id,
    board_id: row.board_id,
    user_id: row.user_id,
    action: row.action,
    message: row.message,
    metadata: parseMetadata(row.metadata),
    created_at: serializeDate(row.created_at),
    user_name: row.user_name,
    user_avatar: row.user_avatar,
  }
}

function parseMetadata(value: ActivityRow['metadata']): Record<string, unknown> | null {
  if (!value) return null
  if (typeof value === 'object') return value
  try {
    const parsed = JSON.parse(value)
    return parsed && typeof parsed === 'object' ? parsed : null
  } catch {
    return null
  }
}

function serializeDate(value: Date | string | null | undefined): string | undefined {
  if (!value) return undefined
  return value instanceof Date ? value.toISOString() : value
}
