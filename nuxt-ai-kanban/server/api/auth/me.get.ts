import { getCookie, setResponseStatus } from 'h3'
import { authService } from '../../services/auth.service'
import { getAuthCookieName } from '../../utils/auth-cookie'
import { toApiError } from '../../utils/api-error'

export default defineEventHandler(async (event) => {
  try {
    const token = getCookie(event, getAuthCookieName())
    return await authService.me(token)
  } catch (error) {
    const apiError = toApiError(error)
    setResponseStatus(event, apiError.statusCode)
    return { error: apiError.message }
  }
})
