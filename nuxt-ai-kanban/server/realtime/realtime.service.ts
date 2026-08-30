import type { Server } from 'socket.io'
import type { BoardActivity } from '../../app/types/board'
import { queryOne } from '../services/db.service'

interface BoardAccessRow {
  id: string
}

interface ActivityRow {
  id: string
  board_id: string
  user_id: string | null
  action: string
  message: string
  metadata: Record<string, unknown> | string | null
  created_at: Date | string
  user_name: string | null
  user_avatar: string | null
}

let io: Server | null = null

export const realtimeService = {
  setIo(server: Server) {
    io = server
  },

  getIo() {
    return io
  },

  boardRoom(boardId: string): string {
    return `board:${boardId}`
  },

  userRoom(userId: string): string {
    return `user:${userId}`
  },

  emitToBoard(boardId: string, event: string, payload: unknown) {
    io?.to(this.boardRoom(boardId)).emit(event, payload)
  },

  emitToUser(userId: string, event: string, payload: unknown) {
    io?.to(this.userRoom(userId)).emit(event, payload)
  },

  async logActivity({
    boardId,
    userId,
    action,
    message,
    metadata,
  }: {
    boardId: string
    userId: string | null
    action: string
    message: string
    metadata?: Record<string, unknown> | null
  }): Promise<BoardActivity> {
    const row = await queryOne<ActivityRow>(
      `WITH inserted AS (
         INSERT INTO activities (board_id, user_id, action, message, metadata)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING id, board_id, user_id, action, message, metadata, created_at
       )
       SELECT inserted.*, u.name AS user_name, u.avatar_url AS user_avatar
         FROM inserted
         LEFT JOIN users u ON u.id = inserted.user_id`,
      [boardId, userId, action, message, metadata ? JSON.stringify(metadata) : null],
    )

    if (!row) throw new Error('Failed to log activity')

    const activity = toActivity(row)
    this.emitToBoard(boardId, 'activity:new', activity)
    return activity
  },

  async userCanAccessBoard(userId: string, boardId: string): Promise<boolean> {
    const access = await queryOne<BoardAccessRow>(
      `SELECT b.id
         FROM boards b
         LEFT JOIN board_members bm ON bm.board_id = b.id AND bm.user_id = $1
        WHERE b.id = $2
          AND (b.owner_id = $1 OR bm.user_id = $1)`,
      [userId, boardId],
    )

    return Boolean(access)
  },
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
