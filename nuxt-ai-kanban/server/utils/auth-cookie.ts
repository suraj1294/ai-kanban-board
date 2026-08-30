import type { CookieSerializeOptions } from 'cookie-es'

const DEFAULT_COOKIE_NAME = 'kanban_token'
const DEFAULT_COOKIE_SAME_SITE = 'lax'

export function getAuthCookieName(): string {
  const config = useRuntimeConfig()
  return config.cookieName || process.env.COOKIE_NAME || process.env.NUXT_COOKIE_NAME || DEFAULT_COOKIE_NAME
}

export function buildAuthCookieOptions(): CookieSerializeOptions {
  const config = useRuntimeConfig()
  const secure = resolveCookieSecure(
    config.cookieSecure || process.env.COOKIE_SECURE || process.env.NUXT_COOKIE_SECURE,
    config.nodeEnv || process.env.NODE_ENV,
  )
  const sameSite = (config.cookieSameSite || process.env.COOKIE_SAME_SITE || process.env.NUXT_COOKIE_SAME_SITE || DEFAULT_COOKIE_SAME_SITE) as CookieSerializeOptions['sameSite']
  const maxAge = parseCookieMaxAge(config.jwtExpiresIn || process.env.JWT_EXPIRES_IN || process.env.NUXT_JWT_EXPIRES_IN)
  const domain = config.cookieDomain || process.env.COOKIE_DOMAIN || process.env.NUXT_COOKIE_DOMAIN || undefined

  return {
    httpOnly: true,
    secure,
    sameSite,
    path: '/',
    ...(typeof maxAge === 'number' ? { maxAge } : {}),
    ...(domain ? { domain } : {}),
  }
}

function resolveCookieSecure(cookieSecure?: string, nodeEnv?: string): boolean {
  const override = cookieSecure?.trim().toLowerCase()

  if (override === 'true') return true
  if (override === 'false') return false

  return nodeEnv === 'production'
}

export function parseCookieMaxAge(expiresIn?: string): number | undefined {
  if (!expiresIn) return undefined

  const value = expiresIn.trim().toLowerCase()
  if (!value) return undefined
  if (/^\d+$/.test(value)) return Number(value)

  const match = value.match(/^(\d+)([smhd])$/)
  if (!match) return undefined

  const amount = Number(match[1])
  const unit = match[2] as 's' | 'm' | 'h' | 'd'
  const secondsByUnit: Record<typeof unit, number> = {
    s: 1,
    m: 60,
    h: 60 * 60,
    d: 60 * 60 * 24,
  }

  return amount * secondsByUnit[unit]
}
