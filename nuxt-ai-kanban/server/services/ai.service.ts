import type {
  AiBoardSummary,
  AiBreakdownInput,
  AiBreakdownPayload,
  AiGeneratedTaskInput,
  AiGeneratedTasksPayload,
  AiTaskSuggestion,
  BoardTask,
} from '../../app/types/board'
import { ApiError } from '../utils/api-error'
import { queryMany, queryOne, withTransaction } from './db.service'
import { realtimeService } from '../realtime/realtime.service'

const VALID_PRIORITIES = ['low', 'medium', 'high', 'urgent'] as const

type Priority = (typeof VALID_PRIORITIES)[number]

interface BoardAccessRow {
  id: string
  role: 'owner' | 'admin' | 'member'
}

interface ColumnRow {
  id: string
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

interface GeminiResponse {
  candidates?: Array<{
    content?: {
      parts?: Array<{ text?: string }>
    }
  }>
}

interface GeminiStreamChunk {
  candidates?: Array<{
    content?: {
      parts?: Array<{ text?: string }>
    }
  }>
}

interface ZaiChatCompletionResponse {
  choices?: Array<{
    message?: {
      content?: string | null
      reasoning_content?: string | null
    }
  }>
  message?: string
}

interface ZaiStreamChunk {
  choices?: Array<{
    delta?: {
      content?: string | null
      reasoning_content?: string | null
    }
    message?: {
      content?: string | null
      reasoning_content?: string | null
    }
  }>
  message?: string
}

interface GeminiConfig {
  apiKey: string
  model: string
}

interface ZaiConfig {
  apiKey: string
  model: string
  baseUrl: string
  thinkingType: string
  temperature: number
  maxTokens: number
}

export const aiService = {
  async generateTasks(userId: string, boardId: string, input: AiGeneratedTaskInput): Promise<AiGeneratedTasksPayload> {
    await ensureBoardAccess(userId, boardId)

    const goal = (input.goal || '').trim()
    const count = clampCount(input.count)
    const columnId = input.column_id

    if (!goal) throw new ApiError(400, 'A project goal is required')

    const suggestions = await generateTaskSuggestions(goal, count)
    if (!suggestions.length) throw new ApiError(502, 'AI did not return a task list')

    if (!columnId) return { tasks: suggestions, persisted: false }

    await ensureColumnInBoard(columnId, boardId)

    const created = await withTransaction(async (client) => {
      const base = await client.query<PositionRow>(
        'SELECT COALESCE(MAX(position), 0) AS pos FROM tasks WHERE column_id = $1',
        [columnId],
      )
      let position = Number(base.rows[0]?.pos ?? 0)
      const tasks: BoardTask[] = []

      for (const suggestion of suggestions) {
        position += 1000
        const inserted = await client.query<{ id: string }>(
          `INSERT INTO tasks (board_id, column_id, title, description, priority, position, created_by)
           VALUES ($1, $2, $3, $4, $5, $6, $7)
           RETURNING id`,
          [boardId, columnId, suggestion.title, suggestion.description, suggestion.priority, position, userId],
        )

        const taskId = inserted.rows[0]?.id
        if (!taskId) throw new ApiError(500, 'Failed to create AI task')

        const task = await client.query<TaskRow>(
          `SELECT t.*,
                  a.name AS assignee_name,
                  a.email AS assignee_email,
                  a.avatar_url AS assignee_avatar
             FROM tasks t
             LEFT JOIN users a ON a.id = t.assignee_id
            WHERE t.id = $1`,
          [taskId],
        )
        if (task.rows[0]) tasks.push(toTask(task.rows[0]))
      }

      return tasks
    })

    for (const task of created) {
      realtimeService.emitToBoard(boardId, 'task:created', task)
    }

    await realtimeService.logActivity({
      boardId,
      userId,
      action: 'ai.tasks_generated',
      message: `Generated ${created.length} AI task${created.length === 1 ? '' : 's'}`,
      metadata: { taskIds: created.map((task) => task.id), columnId },
    })

    return { tasks: created, persisted: true }
  },

  async breakdownTask(userId: string, boardId: string, input: AiBreakdownInput): Promise<AiBreakdownPayload> {
    await ensureBoardAccess(userId, boardId)

    const count = clampBreakdownCount(input.count)
    let title = (input.title || '').trim()
    let description = (input.description || '').trim()

    let sourceColumnId = input.column_id || ''

    if (input.taskId) {
      const task = await queryOne<{ title: string; description: string | null; column_id: string }>(
        'SELECT title, description, column_id FROM tasks WHERE id = $1 AND board_id = $2',
        [input.taskId, boardId],
      )
      if (!task) throw new ApiError(404, 'Task not found')
      title = task.title
      description = task.description || ''
      sourceColumnId = task.column_id
    }

    if (!title) throw new ApiError(400, 'A task title (or taskId) is required')

    const subtasks = await generateSubtaskSuggestions(title, description, count)
    if (!subtasks.length) throw new ApiError(502, 'AI did not return subtasks')

    if (!sourceColumnId) return { subtasks, persisted: false }

    await ensureColumnInBoard(sourceColumnId, boardId)
    const tasks = await createTasksFromSuggestions(boardId, sourceColumnId, userId, subtasks)

    for (const task of tasks) {
      realtimeService.emitToBoard(boardId, 'task:created', task)
    }

    await realtimeService.logActivity({
      boardId,
      userId,
      action: 'ai.task_breakdown',
      message: `Created ${tasks.length} AI breakdown task${tasks.length === 1 ? '' : 's'}`,
      metadata: { sourceTaskId: input.taskId || null, taskIds: tasks.map((task) => task.id), columnId: sourceColumnId },
    })

    return { subtasks, tasks, persisted: true }
  },

  async summarizeBoard(userId: string, boardId: string): Promise<{ summary: AiBoardSummary }> {
    const summaryInput = await getBoardSummaryInput(userId, boardId)
    const summary = await generateBoardSummary(summaryInput)

    return { summary }
  },

  async streamBoardSummary(userId: string, boardId: string, onChunk: (text: string) => void): Promise<AiBoardSummary> {
    const summaryInput = await getBoardSummaryInput(userId, boardId)
    const text = await streamBoardSummaryText(summaryInput, onChunk)
    return normalizeSummary(extractJson(text))
  },

  async streamBoardSummaryMarkdown(
    userId: string,
    boardId: string,
    onChunk: (text: string) => void,
    onThinking?: (message: string) => void,
  ): Promise<string> {
    const summaryInput = await getBoardSummaryInput(userId, boardId)
    return streamPrompt(buildBoardSummaryMarkdownPrompt(summaryInput), onChunk, onThinking)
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
  if (!column) throw new ApiError(400, 'column_id does not belong to this board')
}

async function generateTaskSuggestions(goal: string, count: number): Promise<AiTaskSuggestion[]> {
  const prompt = `You are a senior project manager. Break the following project goal into ${count} concrete, actionable Kanban tasks.
Goal: "${goal}"

Respond ONLY with a JSON array. Each item: { "title": string, "description": string (1-2 sentences), "priority": "low"|"medium"|"high"|"urgent" }.
No markdown, no commentary.`
  const json = extractJson(await runPrompt(prompt))
  if (!Array.isArray(json)) throw new ApiError(502, 'AI did not return a task list')
  return json.map(normalizeTask).filter((task) => task.title)
}

async function createTasksFromSuggestions(
  boardId: string,
  columnId: string,
  userId: string,
  suggestions: AiTaskSuggestion[],
): Promise<BoardTask[]> {
  if (!suggestions.length) return []

  return withTransaction(async (client) => {
    const base = await client.query<PositionRow>(
      'SELECT COALESCE(MAX(position), 0) AS pos FROM tasks WHERE column_id = $1',
      [columnId],
    )
    let position = Number(base.rows[0]?.pos ?? 0)
    const values: unknown[] = []
    const rows = suggestions.map((suggestion, index) => {
      position += 1000
      values.push(boardId, columnId, suggestion.title, suggestion.description || null, suggestion.priority, position, userId)
      const offset = index * 7
      return `($${offset + 1}, $${offset + 2}, $${offset + 3}, $${offset + 4}, $${offset + 5}, $${offset + 6}, $${offset + 7})`
    })

    const result = await client.query<TaskRow>(
      `WITH inserted AS (
         INSERT INTO tasks (board_id, column_id, title, description, priority, position, created_by)
         VALUES ${rows.join(', ')}
         RETURNING *
       )
       SELECT inserted.*,
              a.name AS assignee_name,
              a.email AS assignee_email,
              a.avatar_url AS assignee_avatar
         FROM inserted
         LEFT JOIN users a ON a.id = inserted.assignee_id
        ORDER BY inserted.position ASC`,
      values,
    )

    return result.rows.map(toTask)
  })
}

async function generateSubtaskSuggestions(title: string, description: string, count: number): Promise<AiTaskSuggestion[]> {
  const prompt = `Break the following task into ${count} smaller, sequential subtasks.
Task title: "${title}"
Task details: "${description || 'n/a'}"

Respond ONLY with a JSON array. Each item: { "title": string, "description": string (short), "priority": "low"|"medium"|"high"|"urgent" }.
No markdown, no commentary.`
  const json = extractJson(await runPrompt(prompt))
  if (!Array.isArray(json)) throw new ApiError(502, 'AI did not return subtasks')
  return json.map(normalizeTask).filter((task) => task.title)
}

interface BoardSummaryInput {
  boardTitle: string
  columns: Array<{ title: string; tasks: Array<{ title: string; priority: string }> }>
}

async function getBoardSummaryInput(userId: string, boardId: string): Promise<BoardSummaryInput> {
  await ensureBoardAccess(userId, boardId)

  const [board, columns, tasks] = await Promise.all([
    queryOne<{ title: string }>('SELECT title FROM boards WHERE id = $1', [boardId]),
    queryMany<{ id: string; title: string }>('SELECT id, title FROM columns WHERE board_id = $1 ORDER BY position ASC', [boardId]),
    queryMany<{ column_id: string; title: string; priority: string }>(
      'SELECT column_id, title, priority FROM tasks WHERE board_id = $1',
      [boardId],
    ),
  ])

  return {
    boardTitle: board?.title || 'Board',
    columns: columns.map((column) => ({
      title: column.title,
      tasks: tasks.filter((task) => task.column_id === column.id),
    })),
  }
}

async function generateBoardSummary(input: BoardSummaryInput): Promise<AiBoardSummary> {
  const json = extractJson(await runPrompt(buildBoardSummaryPrompt(input)))
  return normalizeSummary(json)
}

async function streamBoardSummaryText(input: BoardSummaryInput, onChunk: (text: string) => void): Promise<string> {
  return streamPrompt(buildBoardSummaryPrompt(input), onChunk)
}

function buildBoardSummaryPrompt(input: BoardSummaryInput): string {
  const snapshot = buildBoardSnapshot(input)

  return `You are a scrum master. Write a concise sprint summary for the Kanban board "${input.boardTitle}".
Current board state:
${snapshot}

Respond ONLY with JSON: {
  "headline": string (one sentence overview),
  "completed": string[] (key done items),
  "inProgress": string[] (what's actively being worked),
  "risks": string[] (blockers/risks/overdue concerns),
  "recommendations": string[] (next priorities)
}
No markdown, no commentary.`
}

function buildBoardSummaryMarkdownPrompt(input: BoardSummaryInput): string {
  const snapshot = buildBoardSnapshot(input)

  return `You are a scrum master. Write a concise, chat-friendly sprint summary for the Kanban board "${input.boardTitle}".
Current board state:
${snapshot}

Respond in Markdown only. Use this exact structure:

## Sprint snapshot
One short paragraph with the overall state.

## Completed
- Key completed item or "No completed work yet."

## In progress
- Key active work item or "No active work yet."

## Risks & blockers
- Risk, blocker, or "No major risks identified."

## Recommendations
- Concrete next priority.

Keep bullets short and practical. Do not wrap the response in code fences.`
}

function buildBoardSnapshot(input: BoardSummaryInput): string {
  return input.columns
    .map((column) => {
      const tasks = column.tasks.map((task) => `  - ${task.title} [${task.priority}]`).join('\n') || '  (none)'
      return `${column.title} (${column.tasks.length}):\n${tasks}`
    })
    .join('\n')
}

async function runPrompt(prompt: string): Promise<string> {
  const provider = resolveAiProvider()
  if (provider === 'zai' || provider === 'z.ai') return runZaiPrompt(prompt)
  return runGeminiPrompt(prompt)
}

async function streamPrompt(prompt: string, onChunk: (text: string) => void, onThinking?: (message: string) => void): Promise<string> {
  const provider = resolveAiProvider()
  if (provider === 'zai' || provider === 'z.ai') return streamZaiPrompt(prompt, onChunk, onThinking)
  return streamGeminiPrompt(prompt, onChunk, onThinking)
}

async function runGeminiPrompt(prompt: string): Promise<string> {
  const { apiKey, model } = resolveGeminiConfig()

  if (!apiKey || apiKey === 'your-gemini-api-key') {
    throw new ApiError(503, 'Gemini API key is not configured on the server')
  }

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
      },
    )

    if (!response.ok) {
      if (response.status === 429) {
        throw new ApiError(429, 'AI quota exceeded. Check your Gemini plan/billing and try again later.')
      }
      if ([400, 401, 403].includes(response.status)) {
        throw new ApiError(503, 'AI request rejected — verify your GEMINI_API_KEY is valid.')
      }
      throw new ApiError(502, 'The AI service is temporarily unavailable. Please try again.')
    }

    const data = (await response.json()) as GeminiResponse
    const text = data.candidates?.[0]?.content?.parts?.map((part) => part.text || '').join('\n').trim()
    if (!text) throw new ApiError(502, 'AI returned an unexpected response')
    return text
  } catch (error) {
    if (error instanceof ApiError) throw error
    throw new ApiError(502, 'The AI service is temporarily unavailable. Please try again.')
  }
}

async function runZaiPrompt(prompt: string): Promise<string> {
  const { apiKey, model, baseUrl, thinkingType, temperature, maxTokens } = resolveZaiConfig()

  if (!apiKey || apiKey === 'your-zai-api-key') {
    throw new ApiError(503, 'Z.AI API key is not configured on the server')
  }

  try {
    const response = await fetch(`${baseUrl.replace(/\/$/, '')}/chat/completions`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model,
        messages: [{ role: 'user', content: prompt }],
        thinking: { type: thinkingType },
        max_tokens: maxTokens,
        temperature,
        stream: false,
      }),
    })

    if (!response.ok) throw mapZaiError(response.status)

    const data = (await response.json()) as ZaiChatCompletionResponse
    const text = (data.choices?.[0]?.message?.content || data.choices?.[0]?.message?.reasoning_content || data.message || '').trim()
    if (!text) throw new ApiError(502, 'AI returned an unexpected response')
    return text
  } catch (error) {
    if (error instanceof ApiError) throw error
    throw new ApiError(502, 'The AI service is temporarily unavailable. Please try again.')
  }
}

async function streamGeminiPrompt(prompt: string, onChunk: (text: string) => void, onThinking?: (message: string) => void): Promise<string> {
  const { apiKey, model } = resolveGeminiConfig()

  if (!apiKey || apiKey === 'your-gemini-api-key') {
    throw new ApiError(503, 'Gemini API key is not configured on the server')
  }

  try {
    onThinking?.(`Connecting to Gemini (${model})…`)
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:streamGenerateContent?alt=sse&key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: {
          Accept: 'text/event-stream',
          'Cache-Control': 'no-cache',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
      },
    )

    if (!response.ok) throw mapGeminiError(response.status)
    if (!response.body) throw new ApiError(502, 'AI returned an unexpected response')

    onThinking?.('Gemini accepted the request; waiting for streamed text…')
    return parseSseStream(response.body, (data) => {
      const parsed = JSON.parse(data) as GeminiStreamChunk
      return parsed.candidates?.[0]?.content?.parts?.map((part) => part.text || '').join('') || ''
    }, onChunk)
  } catch (error) {
    if (error instanceof ApiError) throw error
    throw new ApiError(502, 'The AI service is temporarily unavailable. Please try again.')
  }
}

async function streamZaiPrompt(prompt: string, onChunk: (text: string) => void, onThinking?: (message: string) => void): Promise<string> {
  const { apiKey, model, baseUrl, thinkingType, temperature, maxTokens } = resolveZaiConfig()

  if (!apiKey || apiKey === 'your-zai-api-key') {
    throw new ApiError(503, 'Z.AI API key is not configured on the server')
  }

  try {
    onThinking?.(`Connecting to Z.ai (${model})…`)
    const response = await fetch(`${baseUrl.replace(/\/$/, '')}/chat/completions`, {
      method: 'POST',
      headers: {
        Accept: 'text/event-stream',
        Authorization: `Bearer ${apiKey}`,
        'Cache-Control': 'no-cache',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model,
        messages: [{ role: 'user', content: prompt }],
        thinking: { type: thinkingType },
        max_tokens: maxTokens,
        temperature,
        stream: true,
      }),
    })

    if (!response.ok) throw mapZaiError(response.status)
    if (!response.body) throw new ApiError(502, 'AI returned an unexpected response')

    onThinking?.('Z.ai accepted the request; waiting for streamed text…')
    return parseSseStream(response.body, (data) => {
      const parsed = JSON.parse(data) as ZaiStreamChunk
      return (
        parsed.choices?.[0]?.delta?.content ||
        parsed.choices?.[0]?.delta?.reasoning_content ||
        parsed.choices?.[0]?.message?.content ||
        parsed.choices?.[0]?.message?.reasoning_content ||
        parsed.message ||
        ''
      )
    }, onChunk)
  } catch (error) {
    if (error instanceof ApiError) throw error
    throw new ApiError(502, 'The AI service is temporarily unavailable. Please try again.')
  }
}

async function parseSseStream(
  body: ReadableStream<Uint8Array>,
  extractChunk: (data: string) => string,
  onChunk: (text: string) => void,
): Promise<string> {
  const reader = body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''
  let fullText = ''

  const processData = (data: string) => {
    if (!data || data === '[DONE]') return
    const text = extractChunk(data)
    if (!text) return
    fullText += text
    onChunk(text)
  }

  while (true) {
    const { done, value } = await reader.read()
    if (done) break

    buffer += decoder.decode(value, { stream: true })
    const lines = buffer.split(/\r?\n/)
    buffer = lines.pop() || ''

    for (const line of lines) {
      const trimmed = line.trim()
      if (!trimmed.startsWith('data:')) continue
      processData(trimmed.slice(5).trim())
    }
  }

  const finalLine = buffer.trim()
  if (finalLine.startsWith('data:')) processData(finalLine.slice(5).trim())

  const text = fullText.trim()
  if (!text) throw new ApiError(502, 'AI returned an unexpected response')
  return text
}

function mapGeminiError(status: number): ApiError {
  if (status === 429) return new ApiError(429, 'AI quota exceeded. Check your Gemini plan/billing and try again later.')
  if ([400, 401, 403].includes(status)) return new ApiError(503, 'AI request rejected — verify your GEMINI_API_KEY is valid.')
  return new ApiError(502, 'The AI service is temporarily unavailable. Please try again.')
}

function mapZaiError(status: number): ApiError {
  if (status === 429) return new ApiError(429, 'AI quota exceeded. Check your Z.ai plan/billing and try again later.')
  if ([400, 401, 403].includes(status)) return new ApiError(503, 'AI request rejected — verify your ZAI_API_KEY and ZAI_MODEL are valid.')
  return new ApiError(502, 'The AI service is temporarily unavailable. Please try again.')
}

function resolveAiProvider(): string {
  const config = useRuntimeConfig()
  return stringFromConfig(config.aiProvider, process.env.AI_PROVIDER, process.env.NUXT_AI_PROVIDER, 'gemini').toLowerCase()
}

function resolveGeminiConfig(): GeminiConfig {
  const config = useRuntimeConfig()
  return {
    apiKey: stringFromConfig(config.geminiApiKey, process.env.GEMINI_API_KEY, process.env.NUXT_GEMINI_API_KEY, ''),
    model: stringFromConfig(config.geminiModel, process.env.GEMINI_MODEL, process.env.NUXT_GEMINI_MODEL, 'gemini-2.0-flash'),
  }
}

function resolveZaiConfig(): ZaiConfig {
  const config = useRuntimeConfig()
  const temperature = stringFromConfig(config.zaiTemperature, process.env.ZAI_TEMPERATURE, process.env.NUXT_ZAI_TEMPERATURE, '0.6')
  const maxTokens = stringFromConfig(config.zaiMaxTokens, process.env.ZAI_MAX_TOKENS, process.env.NUXT_ZAI_MAX_TOKENS, '4096')

  return {
    apiKey: stringFromConfig(config.zaiApiKey, process.env.ZAI_API_KEY, process.env.NUXT_ZAI_API_KEY, ''),
    model: stringFromConfig(config.zaiModel, process.env.ZAI_MODEL, process.env.NUXT_ZAI_MODEL, 'glm-4.5'),
    baseUrl: stringFromConfig(config.zaiBaseUrl, process.env.ZAI_BASE_URL, process.env.NUXT_ZAI_BASE_URL, 'https://api.z.ai/api/paas/v4'),
    thinkingType: stringFromConfig(config.zaiThinkingType, process.env.ZAI_THINKING_TYPE, process.env.NUXT_ZAI_THINKING_TYPE, 'disabled'),
    temperature: parseNumberConfig(temperature, 0.6),
    maxTokens: parseIntegerConfig(maxTokens, 4096),
  }
}

function stringFromConfig(...values: Array<unknown>): string {
  for (const value of values) {
    if (typeof value === 'string' && value.trim()) return value.trim()
    if (typeof value === 'number' && Number.isFinite(value)) return String(value)
  }
  return ''
}

function parseNumberConfig(value: string, fallback: number): number {
  const parsed = Number.parseFloat(value)
  return Number.isFinite(parsed) ? parsed : fallback
}

function parseIntegerConfig(value: string, fallback: number): number {
  const parsed = Number.parseInt(value, 10)
  return Number.isFinite(parsed) ? parsed : fallback
}

function extractJson(text: string): unknown {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i)
  const candidate = fenced?.[1] ?? text
  const start = candidate.search(/[\[{]/)
  if (start === -1) throw new ApiError(502, 'AI returned an unexpected response')
  const end = Math.max(candidate.lastIndexOf(']'), candidate.lastIndexOf('}'))

  try {
    return JSON.parse(candidate.slice(start, end + 1))
  } catch {
    throw new ApiError(502, 'Failed to parse AI response')
  }
}

function normalizeTask(value: unknown): AiTaskSuggestion {
  const task = value && typeof value === 'object' ? value as Record<string, unknown> : {}
  const priority = typeof task.priority === 'string' && isPriority(task.priority) ? task.priority : 'medium'

  return {
    title: String(task.title || task.name || '').trim().slice(0, 200),
    description: String(task.description || '').trim().slice(0, 1000),
    priority,
  }
}

function clampCount(value: number | undefined): number {
  const parsed = Number.parseInt(String(value ?? 6), 10)
  if (Number.isNaN(parsed)) return 6
  return Math.min(Math.max(parsed, 1), 15)
}

function clampBreakdownCount(value: number | undefined): number {
  const parsed = Number.parseInt(String(value ?? 5), 10)
  if (Number.isNaN(parsed)) return 5
  return Math.min(Math.max(parsed, 1), 12)
}

function normalizeSummary(value: unknown): AiBoardSummary {
  const summary = value && typeof value === 'object' ? value as Record<string, unknown> : {}
  return {
    headline: typeof summary.headline === 'string' ? summary.headline : undefined,
    completed: stringArray(summary.completed),
    inProgress: stringArray(summary.inProgress),
    risks: stringArray(summary.risks),
    recommendations: stringArray(summary.recommendations),
  }
}

function stringArray(value: unknown): string[] {
  return Array.isArray(value) ? value.map((item) => String(item).trim()).filter(Boolean) : []
}

function isPriority(value: string): value is Priority {
  return VALID_PRIORITIES.includes(value as Priority)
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
