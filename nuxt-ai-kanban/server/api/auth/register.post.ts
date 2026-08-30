import { readBody, setCookie, setResponseStatus } from 'h3'
import type { RegisterInput } from '../../../app/types/auth'
import { authService } from '../../services/auth.service'
import { buildAuthCookieOptions, getAuthCookieName } from '../../utils/auth-cookie'
import { toApiError } from '../../utils/api-error'

export default defineEventHandler(async (event) => {
  try {
    const body = await readBody<RegisterInput>(event)
    const { user, token } = await authService.register(body)
    setCookie(event, getAuthCookieName(), token, buildAuthCookieOptions())
    return { user }
  } catch (error) {
    const apiError = toApiError(error)
    setResponseStatus(event, apiError.statusCode)
    return { error: apiError.message }
  }
})
