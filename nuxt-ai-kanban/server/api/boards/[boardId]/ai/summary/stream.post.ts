import { getRouterParam } from 'h3'
import { aiService } from '../../../../../services/ai.service'
import { ApiError, toApiError } from '../../../../../utils/api-error'
import { requireUser } from '../../../../../utils/require-user'

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  const boardId = getRouterParam(event, 'boardId')
  if (!boardId) throw new ApiError(400, 'Board id is required')

  const response = event.node.res
  response.statusCode = 200
  response.setHeader('Content-Type', 'text/event-stream; charset=utf-8')
  response.setHeader('Cache-Control', 'no-cache, no-transform')
  response.setHeader('Connection', 'keep-alive')
  response.setHeader('X-Accel-Buffering', 'no')
  response.flushHeaders?.()

  const send = (eventName: string, data: unknown) => {
    response.write(`event: ${eventName}\ndata: ${JSON.stringify(data)}\n\n`)
  }

  let thinkingTimer: ReturnType<typeof setInterval> | null = null
  let thinkingIndex = 0
  const thinkingMessages = [
    'Preparing board context…',
    'Reviewing columns and task priorities…',
    'Asking the AI to draft a concise sprint summary…',
    'Waiting for the first streamed tokens…',
  ]

  const sendThinking = () => {
    const message = thinkingMessages[Math.min(thinkingIndex, thinkingMessages.length - 1)]
    thinkingIndex += 1
    send('thinking', { message })
  }

  try {
    send('ready', {})
    sendThinking()
    thinkingTimer = setInterval(sendThinking, 1200)

    const markdown = await aiService.streamBoardSummaryMarkdown(
      user.id,
      boardId,
      (text) => {
        if (thinkingTimer) {
          clearInterval(thinkingTimer)
          thinkingTimer = null
        }
        send('chunk', { text })
      },
      (message) => {
        send('thinking', { message })
      },
    )
    send('done', { markdown })
  } catch (error) {
    const apiError = toApiError(error)
    send('error', { error: apiError.message })
  } finally {
    if (thinkingTimer) clearInterval(thinkingTimer)
    response.end()
  }
})
