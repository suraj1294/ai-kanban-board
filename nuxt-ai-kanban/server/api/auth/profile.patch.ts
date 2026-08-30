import { readBody, setResponseStatus } from 'h3'
import type { ProfileUpdateInput } from '../../../app/types/auth'
import { authService } from '../../services/auth.service'
import { toApiError } from '../../utils/api-error'
import { requireUser } from '../../utils/require-user'

export default defineEventHandler(async (event) => {
  try {
    const user = await requireUser(event)
    const body = await readBody<ProfileUpdateInput>(event)
    return await authService.updateProfile(user.id, body)
  } catch (error) {
    const apiError = toApiError(error)
    setResponseStatus(event, apiError.statusCode)
    return { error: apiError.message }
  }
})
