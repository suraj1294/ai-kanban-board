import { getRouterParam, setResponseStatus } from 'h3'
import { tasksService } from '../../../../services/tasks.service'
import { ApiError, toApiError } from '../../../../utils/api-error'
import { requireUser } from '../../../../utils/require-user'

export default defineEventHandler(async (event) => {
  try {
    const user = await requireUser(event)
    const boardId = getRouterParam(event, 'boardId')
    const taskId = getRouterParam(event, 'taskId')
    if (!boardId) throw new ApiError(400, 'Board id is required')
    if (!taskId) throw new ApiError(400, 'Task id is required')

    return await tasksService.deleteTask(user.id, boardId, taskId)
  } catch (error) {
    const apiError = toApiError(error)
    setResponseStatus(event, apiError.statusCode)
    return { error: apiError.message }
  }
})
