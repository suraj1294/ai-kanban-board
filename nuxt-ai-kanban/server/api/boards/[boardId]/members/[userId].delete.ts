import { setResponseStatus } from 'h3'
import { boardsService } from '../../../../services/boards.service'
import { toApiError } from '../../../../utils/api-error'
import { requireUser } from '../../../../utils/require-user'

export default defineEventHandler(async (event) => {
  try {
    const user = await requireUser(event)
    const boardId = String(event.context.params?.boardId || '')
    const targetUserId = String(event.context.params?.userId || '')
    return await boardsService.removeMember(user.id, boardId, targetUserId)
  } catch (error) {
    const apiError = toApiError(error)
    setResponseStatus(event, apiError.statusCode)
    return { error: apiError.message }
  }
})
