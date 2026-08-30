import { toast } from 'vue-sonner'
import type { AiTaskSuggestion, BoardColumn } from '~/types/board'

type BoardDetailActions = ReturnType<typeof useBoardDetail>

interface BoardAiActionsOptions {
  boardId: MaybeRefOrGetter<string>
  boardState: BoardDetailActions
  columns: MaybeRefOrGetter<readonly BoardColumn[]>
  aiTasksOpen: MaybeRefOrGetter<boolean>
  aiSummaryOpen: MaybeRefOrGetter<boolean>
  openAiTasks: () => void
  closeAiTasks: () => void
  closeAiSummary: () => void
  closeTaskModal: () => void
  onOpenColumnAiTaskModal?: () => void
}

export function useBoardAiActions(options: BoardAiActionsOptions) {
  const aiTaskModal = reactive<{
    goal: string
    count: number
    columnId: string
    suggestions: AiTaskSuggestion[] | null
    status: 'idle' | 'generating' | 'saving' | 'error'
    message: string
  }>({
    goal: '',
    count: 6,
    columnId: '',
    suggestions: null,
    status: 'idle',
    message: '',
  })

  const aiSummary = reactive<{ status: 'idle' | 'loading' | 'error'; message: string; thinking: string; streamedText: string; markdown: string }>({
    status: 'idle',
    message: '',
    thinking: '',
    streamedText: '',
    markdown: '',
  })

  watch(
    () => toValue(options.aiTasksOpen),
    (open) => {
      if (open) openAiTaskModal()
    },
  )

  watch(
    () => toValue(options.aiSummaryOpen),
    (open) => {
      if (open) loadBoardSummary()
    },
  )

  function openColumnAiTaskModal(columnId: string) {
    options.onOpenColumnAiTaskModal?.()
    aiTaskModal.columnId = columnId
    options.openAiTasks()
  }

  function openAiTaskModal() {
    aiTaskModal.status = 'idle'
    aiTaskModal.message = ''
    aiTaskModal.suggestions = null
    aiTaskModal.columnId = aiTaskModal.columnId || toValue(options.columns)[0]?.id || ''
  }

  function closeAiTaskModal() {
    if (aiTaskModal.status === 'generating' || aiTaskModal.status === 'saving') return
    options.closeAiTasks()
    aiTaskModal.goal = ''
    aiTaskModal.count = 6
    aiTaskModal.columnId = toValue(options.columns)[0]?.id || ''
    aiTaskModal.suggestions = null
    aiTaskModal.status = 'idle'
    aiTaskModal.message = ''
  }

  async function generateAiTasks() {
    const goal = aiTaskModal.goal.trim()
    if (!goal) return

    aiTaskModal.status = 'generating'
    aiTaskModal.message = ''
    aiTaskModal.suggestions = null

    try {
      const payload = await options.boardState.generateAiTasks({
        goal,
        count: aiTaskModal.count,
      })
      aiTaskModal.suggestions = payload.tasks as AiTaskSuggestion[]
      aiTaskModal.status = 'idle'
    } catch (error) {
      aiTaskModal.status = 'error'
      aiTaskModal.message = error instanceof Error ? error.message : 'Could not generate tasks'
      toast.error(aiTaskModal.message)
    }
  }

  async function addAllAiTasks() {
    const goal = aiTaskModal.goal.trim()
    if (!goal) return
    if (!aiTaskModal.columnId) {
      aiTaskModal.status = 'error'
      aiTaskModal.message = 'Choose a target column'
      return
    }

    aiTaskModal.status = 'saving'
    aiTaskModal.message = ''

    try {
      const payload = await options.boardState.generateAiTasks({
        goal,
        count: aiTaskModal.count,
        column_id: aiTaskModal.columnId,
      })
      toast.success(`Added ${payload.tasks.length} tasks`)
      aiTaskModal.status = 'idle'
      closeAiTaskModal()
    } catch (error) {
      aiTaskModal.status = 'error'
      aiTaskModal.message = error instanceof Error ? error.message : 'Could not add AI tasks'
      toast.error(aiTaskModal.message)
    }
  }

  async function loadBoardSummary() {
    aiSummary.status = 'loading'
    aiSummary.message = ''
    aiSummary.thinking = ''
    aiSummary.streamedText = ''
    aiSummary.markdown = ''

    try {
      aiSummary.markdown = await streamAiBoardSummary(toValue(options.boardId), {
        onThinking: (message) => {
          aiSummary.thinking = message
        },
        onChunk: (_chunk, fullText) => {
          aiSummary.streamedText = fullText
          aiSummary.thinking = ''
        },
      })
      aiSummary.status = 'idle'
    } catch (error) {
      aiSummary.status = 'error'
      aiSummary.message = error instanceof Error ? error.message : 'Could not summarize board'
      toast.error(aiSummary.message)
    }
  }

  function closeSummaryModal() {
    if (aiSummary.status === 'loading') return
    options.closeAiSummary()
    aiSummary.status = 'idle'
    aiSummary.message = ''
    aiSummary.thinking = ''
    aiSummary.streamedText = ''
    aiSummary.markdown = ''
  }

  return {
    aiTaskModal,
    aiSummary,
    openColumnAiTaskModal,
    openAiTaskModal,
    closeAiTaskModal,
    generateAiTasks,
    addAllAiTasks,
    loadBoardSummary,
    closeSummaryModal,
  }
}
