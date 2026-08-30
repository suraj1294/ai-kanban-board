import type { BoardColumn, ColumnCreateInput, ColumnPayload, ColumnUpdateInput, DeletePayload } from '../../app/types/board'
import { ApiError } from '../utils/api-error'
import { queryOne } from './db.service'
import { realtimeService } from '../realtime/realtime.service'

interface BoardAccessRow {
  id: string
  role: 'owner' | 'admin' | 'member'
}

interface PositionRow {
  pos: string | number
}

interface ColumnRow {
  id: string
  board_id: string
  title: string
  position: string | number
  created_at: Date | string
}

export const columnsService = {
  async createColumn(userId: string, boardId: string, input: ColumnCreateInput): Promise<ColumnPayload> {
    await ensureBoardAccess(userId, boardId)

    const title = (input.title || '').trim()
    if (!title) throw new ApiError(400, 'Column title is required')

    const positionRow = await queryOne<PositionRow>(
      'SELECT COALESCE(MAX(position), 0) + 1000 AS pos FROM columns WHERE board_id = $1',
      [boardId],
    )

    const column = await queryOne<ColumnRow>(
      `INSERT INTO columns (board_id, title, position)
       VALUES ($1, $2, $3)
       RETURNING *`,
      [boardId, title, positionRow?.pos ?? 1000],
    )

    if (!column) throw new ApiError(500, 'Failed to create column')

    const payload = toColumn(column)
    realtimeService.emitToBoard(boardId, 'column:created', payload)
    await realtimeService.logActivity({
      boardId,
      userId,
      action: 'column.created',
      message: `Created column "${payload.title}"`,
      metadata: { columnId: payload.id },
    })
    return { column: payload }
  },

  async updateColumn(userId: string, boardId: string, columnId: string, input: ColumnUpdateInput): Promise<ColumnPayload> {
    await ensureBoardAccess(userId, boardId)

    const title = input.title === undefined ? undefined : input.title.trim()
    if (input.title !== undefined && !title) throw new ApiError(400, 'Column title is required')

    const column = await queryOne<ColumnRow>(
      `UPDATE columns
          SET title = COALESCE($3, title),
              position = COALESCE($4, position)
        WHERE id = $1 AND board_id = $2
        RETURNING *`,
      [columnId, boardId, title ?? null, input.position ?? null],
    )

    if (!column) throw new ApiError(404, 'Column not found')

    const payload = toColumn(column)
    realtimeService.emitToBoard(boardId, 'column:updated', payload)
    await realtimeService.logActivity({
      boardId,
      userId,
      action: input.title !== undefined ? 'column.updated' : 'column.moved',
      message: input.title !== undefined ? `Updated column "${payload.title}"` : `Moved column "${payload.title}"`,
      metadata: { columnId: payload.id, position: payload.position },
    })
    return { column: payload }
  },

  async deleteColumn(userId: string, boardId: string, columnId: string): Promise<DeletePayload> {
    await ensureBoardAccess(userId, boardId)

    const deleted = await queryOne<{ id: string; title: string }>(
      'DELETE FROM columns WHERE id = $1 AND board_id = $2 RETURNING id, title',
      [columnId, boardId],
    )

    if (!deleted) throw new ApiError(404, 'Column not found')

    realtimeService.emitToBoard(boardId, 'column:deleted', { id: columnId })
    await realtimeService.logActivity({
      boardId,
      userId,
      action: 'column.deleted',
      message: `Deleted column "${deleted.title}"`,
      metadata: { columnId },
    })
    return { success: true }
  },
}

async function ensureBoardAccess(userId: string, boardId: string): Promise<BoardAccessRow> {
  const access = await queryOne<BoardAccessRow>(
    `SELECT b.id,
            CASE WHEN b.owner_id = $1 THEN 'owner' ELSE bm.role END AS role
       FROM boards b
       LEFT JOIN board_members bm ON bm.board_id = b.id AND bm.user_id = $1
      WHERE b.id = $2
        AND (b.owner_id = $1 OR bm.user_id = $1)`,
    [userId, boardId],
  )

  if (!access) throw new ApiError(404, 'Board not found')
  return access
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

function serializeDate(value: Date | string | null | undefined): string | undefined {
  if (!value) return undefined
  return value instanceof Date ? value.toISOString() : value
}
