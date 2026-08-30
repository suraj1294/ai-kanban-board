import { setResponseStatus } from 'h3'
import { workspaceService } from '../services/workspace.service'
import { toApiError } from '../utils/api-error'
import { requireUser } from '../utils/require-user'

export default defineEventHandler(async (event) => {
  try {
    const user = await requireUser(event)
    return await workspaceService.getWorkspace(user.id)
  } catch (error) {
    const apiError = toApiError(error)
    setResponseStatus(event, apiError.statusCode)
    return { error: apiError.message }
  }
})
