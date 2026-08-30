import { getRouterParam, setResponseStatus } from 'h3'
import { columnsService } from '../../../../services/columns.service'
import { ApiError, toApiError } from '../../../../utils/api-error'
import { requireUser } from '../../../../utils/require-user'

export default defineEventHandler(async (event) => {
  try {
    const user = await requireUser(event)
    const boardId = getRouterParam(event, 'boardId')
    const columnId = getRouterParam(event, 'columnId')
    if (!boardId) throw new ApiError(400, 'Board id is required')
    if (!columnId) throw new ApiError(400, 'Column id is required')

    return await columnsService.deleteColumn(user.id, boardId, columnId)
  } catch (error) {
    const apiError = toApiError(error)
    setResponseStatus(event, apiError.statusCode)
    return { error: apiError.message }
  }
})
