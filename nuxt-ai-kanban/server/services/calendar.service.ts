import type { CalendarTask, CalendarTasksPayload } from '../../app/types/board'
import { queryMany } from './db.service'

interface CalendarTaskRow {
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
  board_title: string
  board_color: string | null
  column_title: string
}

export const calendarService = {
  async listDueTasks(userId: string): Promise<CalendarTasksPayload> {
    const rows = await queryMany<CalendarTaskRow>(
      `SELECT t.*,
              a.name AS assignee_name,
              a.email AS assignee_email,
              a.avatar_url AS assignee_avatar,
              b.title AS board_title,
              b.color AS board_color,
              c.title AS column_title
         FROM tasks t
         INNER JOIN boards b ON b.id = t.board_id
         INNER JOIN columns c ON c.id = t.column_id
         LEFT JOIN users a ON a.id = t.assignee_id
         LEFT JOIN board_members bm ON bm.board_id = b.id AND bm.user_id = $1
        WHERE t.due_date IS NOT NULL
          AND (b.owner_id = $1 OR bm.user_id = $1)
        ORDER BY t.due_date ASC, b.title ASC, c.position ASC, t.position ASC`,
      [userId],
    )

    return { tasks: rows.map(toCalendarTask) }
  },
}

function toCalendarTask(row: CalendarTaskRow): CalendarTask {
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
    board_title: row.board_title,
    board_color: row.board_color,
    column_title: row.column_title,
    status: row.column_title,
  }
}

function serializeDate(value: Date | string | null | undefined): string | undefined {
  if (!value) return undefined
  return value instanceof Date ? value.toISOString() : value
}
