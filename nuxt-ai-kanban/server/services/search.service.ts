import type { SearchBoardResult, SearchPayload, SearchTaskResult } from '../../app/types/board'
import { queryMany } from './db.service'

interface SearchBoardRow {
  id: string
  title: string
  description: string | null
  color: string | null
  task_count: string | number
  member_count: string | number
  updated_at: Date | string
}

interface SearchTaskRow {
  id: string
  board_id: string
  column_id: string
  title: string
  description: string | null
  priority: string
  due_date: Date | string | null
  board_title: string
  board_color: string | null
  column_title: string
  assignee_name: string | null
  updated_at: Date | string
}

export const searchService = {
  async searchWorkspace(userId: string, query: string): Promise<SearchPayload> {
    const q = query.trim()
    if (q.length < 2) return { boards: [], tasks: [] }

    const pattern = `%${q}%`

    const [boards, tasks] = await Promise.all([
      queryMany<SearchBoardRow>(
        `SELECT b.id,
                b.title,
                b.description,
                b.color,
                b.updated_at,
                (SELECT COUNT(*) FROM tasks t WHERE t.board_id = b.id) AS task_count,
                (SELECT COUNT(*) FROM board_members m WHERE m.board_id = b.id) AS member_count
           FROM boards b
           LEFT JOIN board_members bm ON bm.board_id = b.id AND bm.user_id = $1
          WHERE (b.owner_id = $1 OR bm.user_id = $1)
            AND (b.title ILIKE $2 OR COALESCE(b.description, '') ILIKE $2)
          ORDER BY b.updated_at DESC
          LIMIT 8`,
        [userId, pattern],
      ),
      queryMany<SearchTaskRow>(
        `SELECT t.id,
                t.board_id,
                t.column_id,
                t.title,
                t.description,
                t.priority,
                t.due_date,
                t.updated_at,
                b.title AS board_title,
                b.color AS board_color,
                c.title AS column_title,
                a.name AS assignee_name
           FROM tasks t
           INNER JOIN boards b ON b.id = t.board_id
           INNER JOIN columns c ON c.id = t.column_id
           LEFT JOIN users a ON a.id = t.assignee_id
           LEFT JOIN board_members bm ON bm.board_id = b.id AND bm.user_id = $1
          WHERE (b.owner_id = $1 OR bm.user_id = $1)
            AND (t.title ILIKE $2 OR COALESCE(t.description, '') ILIKE $2 OR b.title ILIKE $2)
          ORDER BY t.updated_at DESC
          LIMIT 12`,
        [userId, pattern],
      ),
    ])

    return {
      boards: boards.map(toBoardResult),
      tasks: tasks.map(toTaskResult),
    }
  },
}

function toBoardResult(row: SearchBoardRow): SearchBoardResult {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    color: row.color,
    task_count: Number(row.task_count || 0),
    member_count: Number(row.member_count || 0),
    updated_at: serializeDate(row.updated_at),
  }
}

function toTaskResult(row: SearchTaskRow): SearchTaskResult {
  return {
    id: row.id,
    board_id: row.board_id,
    column_id: row.column_id,
    title: row.title,
    description: row.description,
    priority: row.priority,
    due_date: serializeDate(row.due_date),
    board_title: row.board_title,
    board_color: row.board_color,
    column_title: row.column_title,
    assignee_name: row.assignee_name,
    updated_at: serializeDate(row.updated_at),
  }
}

function serializeDate(value: Date | string | null | undefined): string | undefined {
  if (!value) return undefined
  return value instanceof Date ? value.toISOString() : value
}
