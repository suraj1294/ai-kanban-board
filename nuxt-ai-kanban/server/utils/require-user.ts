import { getCookie } from 'h3'
import { authService } from '../services/auth.service'
import { getAuthCookieName } from './auth-cookie'

export async function requireUser(event: Parameters<typeof getCookie>[0]) {
  const token = getCookie(event, getAuthCookieName())
  const { user } = await authService.me(token)
  return user
}
