import { readBody, setResponseStatus } from 'h3'
import { boardsService } from '../../../services/boards.service'
import { toApiError } from '../../../utils/api-error'
import { requireUser } from '../../../utils/require-user'
import type { MemberAddInput } from '../../../../app/types/board'

export default defineEventHandler(async (event) => {
  try {
    const user = await requireUser(event)
    const boardId = String(event.context.params?.boardId || '')
    const body = await readBody<MemberAddInput>(event)
    setResponseStatus(event, 201)
    return await boardsService.addMember(user.id, boardId, body)
  } catch (error) {
    const apiError = toApiError(error)
    setResponseStatus(event, apiError.statusCode)
    return { error: apiError.message }
  }
})
