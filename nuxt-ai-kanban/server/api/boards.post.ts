import { readBody, setResponseStatus } from 'h3'
import type { BoardCreateInput } from '../../app/types/board'
import { boardsService } from '../services/boards.service'
import { toApiError } from '../utils/api-error'
import { requireUser } from '../utils/require-user'

export default defineEventHandler(async (event) => {
  try {
    const user = await requireUser(event)
    const body = await readBody<BoardCreateInput>(event)
    const payload = await boardsService.createBoard(user.id, body)
    setResponseStatus(event, 201)
    return payload
  } catch (error) {
    const apiError = toApiError(error)
    setResponseStatus(event, apiError.statusCode)
    return { error: apiError.message }
  }
})
