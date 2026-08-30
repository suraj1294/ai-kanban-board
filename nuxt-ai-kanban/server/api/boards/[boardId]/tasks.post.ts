import { getRouterParam, readBody, setResponseStatus } from 'h3'
import type { TaskCreateInput } from '../../../../app/types/board'
import { tasksService } from '../../../services/tasks.service'
import { ApiError, toApiError } from '../../../utils/api-error'
import { requireUser } from '../../../utils/require-user'

export default defineEventHandler(async (event) => {
  try {
    const user = await requireUser(event)
    const boardId = getRouterParam(event, 'boardId')
    if (!boardId) throw new ApiError(400, 'Board id is required')

    const body = await readBody<TaskCreateInput>(event)
    const payload = await tasksService.createTask(user.id, boardId, body)
    setResponseStatus(event, 201)
    return payload
  } catch (error) {
    const apiError = toApiError(error)
    setResponseStatus(event, apiError.statusCode)
    return { error: apiError.message }
  }
})
