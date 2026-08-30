export type BoardRole = 'owner' | 'admin' | 'member'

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

export interface BoardColumn {
  id: string
  board_id: string
  title: string
  position: number
  created_at?: string
}

export interface BoardTask {
  id: string
  board_id: string
  column_id: string
  title: string
  description?: string | null
  priority: 'low' | 'medium' | 'high' | 'urgent' | string
  due_date?: string | null
  assignee_id?: string | null
  assignee_name?: string | null
  assignee_email?: string | null
  assignee_avatar?: string | null
  position: number
  created_by?: string | null
  created_at?: string
  updated_at?: string
}

export interface MyTask extends BoardTask {
  board_title: string
  board_color?: string | null
  column_title: string
  status: string
}

export interface MyTasksPayload {
  tasks: MyTask[]
}

export interface CalendarTask extends MyTask {}

export interface CalendarTasksPayload {
  tasks: CalendarTask[]
}

export interface BoardMember {
  id: string
  name: string
  email: string
  avatar_url?: string | null
  role: BoardRole
  joined_at?: string
  is_online?: boolean
}

export interface BoardActivity {
  id: string
  board_id: string
  user_id?: string | null
  action: string
  message?: string | null
  metadata?: Record<string, unknown> | null
  created_at?: string
  user_name?: string | null
  user_avatar?: string | null
}

export interface BoardActivityPayload {
  activities: BoardActivity[]
}

export interface WorkspaceMember extends BoardMember {
  boards: string[]
}

export interface WorkspacePayload {
  members: WorkspaceMember[]
}

export interface MemberAddInput {
  email: string
  role?: BoardRole | string
}

export interface MemberPayload {
  member: BoardMember
}

export interface BoardsPayload {
  boards: Board[]
}

export interface BoardPayload {
  board: Board
}

export interface BoardDetailPayload {
  board: Board
  columns: BoardColumn[]
  tasks: BoardTask[]
  members: BoardMember[]
  role: BoardRole
}

export type TaskPriority = 'low' | 'medium' | 'high' | 'urgent'

export interface TaskCreateInput {
  column_id: string
  title: string
  description?: string | null
  priority?: TaskPriority | string
  due_date?: string | null
  assignee_id?: string | null
}

export interface TaskUpdateInput {
  title?: string
  description?: string | null
  priority?: TaskPriority | string
  due_date?: string | null
  assignee_id?: string | null
}

export interface TaskMoveInput {
  column_id: string
  position: number
}

export interface TaskPayload {
  task: BoardTask
}

export interface AiGeneratedTaskInput {
  goal: string
  count?: number
  column_id?: string
}

export interface AiTaskSuggestion {
  title: string
  description: string
  priority: TaskPriority | string
}

export interface AiGeneratedTasksPayload {
  tasks: Array<BoardTask | AiTaskSuggestion>
  persisted: boolean
}

export interface AiBreakdownInput {
  taskId?: string
  title?: string
  description?: string | null
  count?: number
  column_id?: string
}

export interface AiBreakdownPayload {
  subtasks: AiTaskSuggestion[]
  tasks?: BoardTask[]
  persisted?: boolean
}

export interface AiBoardSummary {
  headline?: string
  completed?: string[]
  inProgress?: string[]
  risks?: string[]
  recommendations?: string[]
}

export interface AiSummaryPayload {
  summary: AiBoardSummary
}

export interface ColumnCreateInput {
  title: string
}

export interface ColumnUpdateInput {
  title?: string
  position?: number
}

export interface ColumnPayload {
  column: BoardColumn
}

export interface DeletePayload {
  success: boolean
}

export interface BoardCreateInput {
  title: string
  description?: string
  color?: string
}

export interface SearchBoardResult {
  id: string
  title: string
  description?: string | null
  color?: string | null
  task_count?: number
  member_count?: number
  updated_at?: string
}

export interface SearchTaskResult {
  id: string
  board_id: string
  column_id: string
  title: string
  description?: string | null
  priority: TaskPriority | string
  due_date?: string | null
  board_title: string
  board_color?: string | null
  column_title: string
  assignee_name?: string | null
  updated_at?: string
}

export interface SearchPayload {
  boards: SearchBoardResult[]
  tasks: SearchTaskResult[]
}
