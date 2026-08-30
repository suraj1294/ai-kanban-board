// ── User & Auth ────────────────────────────────────────────

export interface User {
  id: string
  name: string
  email: string
  avatar_url?: string | null
  created_at?: string
}

export interface AuthPayload {
  user: User
}

export interface LoginInput {
  email: string
  password: string
}

export interface RegisterInput {
  name: string
  email: string
  password: string
}

// ── Board ──────────────────────────────────────────────────

export interface Board {
  id: string
  title: string
  description?: string | null
  color?: string | null
  owner_id: string
  task_count?: number
  member_count?: number
  is_owner?: boolean
  created_at?: string
  updated_at?: string
}

export interface BoardCreateInput {
  title: string
  description?: string
  color?: string
}

export interface BoardDetailResponse {
  board: Board
  columns: Column[]
  tasks: Task[]
  members: Member[]
  role: BoardRole
}

// ── Column ─────────────────────────────────────────────────

export interface Column {
  id: string
  board_id: string
  title: string
  position: number
  created_at?: string
}

// ── Task ───────────────────────────────────────────────────

export type Priority = 'low' | 'medium' | 'high' | 'urgent'

export interface PriorityOption {
  value: Priority
  label: string
  color: string
}

export interface Task {
  id: string
  column_id: string
  title: string
  description?: string | null
  priority: Priority
  due_date?: string | null
  position: number
  assignee_id?: string | null
  assignee_name?: string | null
  assignee_avatar?: string | null
  created_at?: string
  updated_at?: string
  /** Added by useWorkspace from parent board context */
  board_id?: string
  board_title?: string
  board_color?: string
  status?: string
}

export interface TaskCreateInput {
  title: string
  description?: string | null
  priority?: Priority
  due_date?: string | null
  assignee_id?: string | null
  column_id: string
}

export interface TaskUpdateInput {
  title?: string
  description?: string | null
  priority?: Priority
  due_date?: string | null
  assignee_id?: string | null
}

export interface TaskMoveInput {
  column_id: string
  position: number
}

// ── Member & Role ──────────────────────────────────────────

export type BoardRole = 'owner' | 'admin' | 'member'

export interface Member {
  id: string
  name: string
  email?: string
  avatar_url?: string | null
  role?: BoardRole
  boards?: string[]
}

// ── Real-time ──────────────────────────────────────────────

export interface PresenceUser {
  id: string
  name: string
  avatar_url?: string | null
}

// ── Activity ───────────────────────────────────────────────

export interface Activity {
  id: string
  board_id: string
  user_id: string
  user_name?: string
  user_avatar?: string | null
  action: string
  message?: string
  entity_type?: string
  entity_title?: string
  created_at: string
}

// ── AI ─────────────────────────────────────────────────────

export interface AIGenerateInput {
  goal: string
  count?: number
  column_id?: string
}

export interface AIBreakdownInput {
  taskId: string
}

export interface AISubtask {
  title: string
  description?: string
  priority: Priority
}

export interface AIGenerateResponse {
  tasks: Task[]
}

export interface AISummary {
  headline: string
  completed: string[]
  inProgress: string[]
  risks: string[]
  recommendations: string[]
}

// ── API ────────────────────────────────────────────────────

export interface ApiError {
  error: string
}

// ── Filters ────────────────────────────────────────────────

export type TaskFilters = {
  priority: Priority | ''
  assignee: string
  search: string
}
