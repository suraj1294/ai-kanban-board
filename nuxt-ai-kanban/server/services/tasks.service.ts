import type { BoardTask, DeletePayload, TaskCreateInput, TaskMoveInput, TaskPayload, TaskUpdateInput } from '../../app/types/board'
import { ApiError } from '../utils/api-error'
import { queryMany, queryOne } from './db.service'
import { realtimeService } from '../realtime/realtime.service'

const PRIORITIES = ['low', 'medium', 'high', 'urgent'] as const

type Priority = (typeof PRIORITIES)[number]

interface BoardAccessRow {
  id: string
  role: 'owner' | 'admin' | 'member'
}

interface ColumnRow {
  id: string
}

interface TaskIdRow {
  id: string
}

interface TaskDeleteRow {
  title: string
}

interface PositionRow {
  pos: string | number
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

export const tasksService = {
  async createTask(userId: string, boardId: string, input: TaskCreateInput): Promise<TaskPayload> {
    await ensureBoardAccess(userId, boardId)

    const title = (input.title || '').trim()
    const columnId = input.column_id
    const priority = normalizePriority(input.priority)

    if (!title) throw new ApiError(400, 'Task title is required')
    if (!columnId) throw new ApiError(400, 'column_id is required')
    await ensureColumnInBoard(columnId, boardId)

    const positionRow = await queryOne<PositionRow>(
      'SELECT COALESCE(MAX(position), 0) + 1000 AS pos FROM tasks WHERE column_id = $1',
      [columnId],
    )

    const inserted = await queryOne<TaskIdRow>(
      `INSERT INTO tasks (board_id, column_id, title, description, priority, due_date, assignee_id, position, created_by)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       RETURNING id`,
      [
        boardId,
        columnId,
        title,
        input.description || null,
        priority,
        input.due_date || null,
        input.assignee_id || null,
        positionRow?.pos ?? 1000,
        userId,
      ],
    )

    if (!inserted) throw new ApiError(500, 'Failed to create task')
    const task = await fetchTask(inserted.id)
    if (!task) throw new ApiError(500, 'Failed to load created task')

    realtimeService.emitToBoard(boardId, 'task:created', task)
    await realtimeService.logActivity({
      boardId,
      userId,
      action: 'task.created',
      message: `Created task "${task.title}"`,
      metadata: { taskId: task.id, columnId: task.column_id },
    })
    return { task }
  },

  async updateTask(userId: string, boardId: string, taskId: string, input: TaskUpdateInput): Promise<TaskPayload> {
    await ensureBoardAccess(userId, boardId)

    if (input.priority !== undefined && !isPriority(input.priority)) {
      throw new ApiError(400, 'Invalid priority')
    }

    const updated = await queryOne<TaskIdRow>(
      `UPDATE tasks
          SET title       = COALESCE($3, title),
              description = COALESCE($4, description),
              priority    = COALESCE($5, priority),
              due_date    = COALESCE($6, due_date),
              assignee_id = $7,
              updated_at  = now()
        WHERE id = $1 AND board_id = $2
        RETURNING id`,
      [
        taskId,
        boardId,
        input.title === undefined ? null : input.title.trim(),
        input.description ?? null,
        input.priority ?? null,
        input.due_date ?? null,
        input.assignee_id === undefined ? null : input.assignee_id,
      ],
    )

    if (!updated) throw new ApiError(404, 'Task not found')
    const task = await fetchTask(updated.id)
    if (!task) throw new ApiError(404, 'Task not found')

    realtimeService.emitToBoard(boardId, 'task:updated', task)
    await realtimeService.logActivity({
      boardId,
      userId,
      action: 'task.updated',
      message: `Updated task "${task.title}"`,
      metadata: { taskId: task.id, columnId: task.column_id },
    })
    return { task }
  },

  async moveTask(userId: string, boardId: string, taskId: string, input: TaskMoveInput): Promise<TaskPayload> {
    await ensureBoardAccess(userId, boardId)

    if (!input.column_id || input.position === undefined) {
      throw new ApiError(400, 'column_id and position are required')
    }
    await ensureColumnInBoard(input.column_id, boardId)

    const updated = await queryOne<TaskIdRow>(
      `UPDATE tasks
          SET column_id = $3,
              position = $4,
              updated_at = now()
        WHERE id = $1 AND board_id = $2
        RETURNING id`,
      [taskId, boardId, input.column_id, input.position],
    )

    if (!updated) throw new ApiError(404, 'Task not found')
    const task = await fetchTask(updated.id)
    if (!task) throw new ApiError(404, 'Task not found')

    realtimeService.emitToBoard(boardId, 'task:moved', task)
    await realtimeService.logActivity({
      boardId,
      userId,
      action: 'task.moved',
      message: `Moved task "${task.title}"`,
      metadata: { taskId: task.id, columnId: task.column_id, position: task.position },
    })
    return { task }
  },

  async deleteTask(userId: string, boardId: string, taskId: string): Promise<DeletePayload> {
    await ensureBoardAccess(userId, boardId)

    const deleted = await queryOne<TaskDeleteRow>(
      'DELETE FROM tasks WHERE id = $1 AND board_id = $2 RETURNING title',
      [taskId, boardId],
    )

    if (!deleted) throw new ApiError(404, 'Task not found')

    realtimeService.emitToBoard(boardId, 'task:deleted', { id: taskId })
    await realtimeService.logActivity({
      boardId,
      userId,
      action: 'task.deleted',
      message: `Deleted task "${deleted.title}"`,
      metadata: { taskId },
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

async function ensureColumnInBoard(columnId: string, boardId: string): Promise<void> {
  const column = await queryOne<ColumnRow>('SELECT id FROM columns WHERE id = $1 AND board_id = $2', [columnId, boardId])
  if (!column) throw new ApiError(400, 'Column does not belong to this board')
}

async function fetchTask(taskId: string): Promise<BoardTask | null> {
  const row = await queryOne<TaskRow>(
    `SELECT t.*,
            a.name AS assignee_name, a.email AS assignee_email, a.avatar_url AS assignee_avatar
       FROM tasks t
       LEFT JOIN users a ON a.id = t.assignee_id
      WHERE t.id = $1`,
    [taskId],
  )

  return row ? toTask(row) : null
}

function normalizePriority(value: string | undefined): Priority {
  return isPriority(value) ? value : 'medium'
}

function isPriority(value: unknown): value is Priority {
  return typeof value === 'string' && PRIORITIES.includes(value as Priority)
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

function serializeDate(value: Date | string | null | undefined): string | undefined {
  if (!value) return undefined
  return value instanceof Date ? value.toISOString() : value
}
