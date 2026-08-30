import { deleteCookie } from 'h3'
import { buildAuthCookieOptions, getAuthCookieName } from '../../utils/auth-cookie'

export default defineEventHandler((event) => {
  deleteCookie(event, getAuthCookieName(), buildAuthCookieOptions())
  return { ok: true }
})
