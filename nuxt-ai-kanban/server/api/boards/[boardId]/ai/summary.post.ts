import { getRouterParam, setResponseStatus } from 'h3'
import { aiService } from '../../../../services/ai.service'
import { ApiError, toApiError } from '../../../../utils/api-error'
import { requireUser } from '../../../../utils/require-user'

export default defineEventHandler(async (event) => {
  try {
    const user = await requireUser(event)
    const boardId = getRouterParam(event, 'boardId')
    if (!boardId) throw new ApiError(400, 'Board id is required')

    return await aiService.summarizeBoard(user.id, boardId)
  } catch (error) {
    const apiError = toApiError(error)
    setResponseStatus(event, apiError.statusCode)
    return { error: apiError.message }
  }
})
