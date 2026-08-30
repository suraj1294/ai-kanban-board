import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import type { StringValue } from 'ms'
import type { AuthPayload, LoginInput, ProfileUpdateInput, RegisterInput, User } from '../../app/types/auth'
import { queryOne } from './db.service'
import { ApiError } from '../utils/api-error'

interface UserRow {
  id: string
  name: string
  email: string
  password_hash: string
  avatar_url: string | null
  created_at: Date
}

interface JwtPayload {
  id: string
  email: string
  name: string
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export const authService = {
  async register(input: RegisterInput): Promise<AuthPayload & { token: string }> {
    const name = (input.name || '').trim()
    const email = (input.email || '').trim().toLowerCase()
    const password = input.password || ''

    if (!name) throw new ApiError(400, 'Name is required')
    if (!EMAIL_RE.test(email)) throw new ApiError(400, 'A valid email is required')
    if (password.length < 6) throw new ApiError(400, 'Password must be at least 6 characters')

    const existing = await queryOne<UserRow>('SELECT id FROM users WHERE email = $1', [email])
    if (existing) throw new ApiError(409, 'Email is already registered')

    const passwordHash = await bcrypt.hash(password, 10)
    const user = await queryOne<UserRow>(
      `INSERT INTO users (name, email, password_hash)
       VALUES ($1, $2, $3)
       RETURNING id, name, email, password_hash, avatar_url, created_at`,
      [name, email, passwordHash],
    )

    if (!user) throw new ApiError(500, 'Could not create account')

    return {
      user: toPublicUser(user),
      token: signToken(user),
    }
  },

  async login(input: LoginInput): Promise<AuthPayload & { token: string }> {
    const email = (input.email || '').trim().toLowerCase()
    const password = input.password || ''

    if (!email || !password) throw new ApiError(400, 'Email and password are required')

    const user = await queryOne<UserRow>(
      'SELECT id, name, email, password_hash, avatar_url, created_at FROM users WHERE email = $1',
      [email],
    )
    if (!user) throw new ApiError(401, 'Invalid email or password')

    const valid = await bcrypt.compare(password, user.password_hash)
    if (!valid) throw new ApiError(401, 'Invalid email or password')

    return {
      user: toPublicUser(user),
      token: signToken(user),
    }
  },

  async me(token: string | undefined): Promise<AuthPayload> {
    if (!token) throw new ApiError(401, 'Invalid or expired token')

    const payload = verifyToken(token)
    const user = await queryOne<UserRow>(
      'SELECT id, name, email, password_hash, avatar_url, created_at FROM users WHERE id = $1',
      [payload.id],
    )
    if (!user) throw new ApiError(404, 'User not found')

    return { user: toPublicUser(user) }
  },

  async updateProfile(userId: string, input: ProfileUpdateInput): Promise<AuthPayload> {
    const name = (input.name || '').trim()
    const avatarUrl = normalizeOptionalUrl(input.avatar_url)

    if (!name) throw new ApiError(400, 'Name is required')

    const user = await queryOne<UserRow>(
      `UPDATE users
          SET name = $2,
              avatar_url = $3
        WHERE id = $1
        RETURNING id, name, email, password_hash, avatar_url, created_at`,
      [userId, name, avatarUrl],
    )

    if (!user) throw new ApiError(404, 'User not found')
    return { user: toPublicUser(user) }
  },
}

function normalizeOptionalUrl(value: string | null | undefined): string | null {
  const trimmed = (value || '').trim()
  if (!trimmed) return null

  try {
    const url = new URL(trimmed)
    if (url.protocol !== 'http:' && url.protocol !== 'https:') throw new Error('Invalid protocol')
    return url.toString()
  } catch {
    throw new ApiError(400, 'Avatar URL must be a valid http(s) URL')
  }
}

function signToken(user: Pick<UserRow, 'id' | 'email' | 'name'>): string {
  const jwtSecret = resolveJwtSecret()

  return jwt.sign(
    {
      id: user.id,
      email: user.email,
      name: user.name,
    },
    jwtSecret,
    { expiresIn: resolveJwtExpiresIn() as StringValue },
  )
}

function verifyToken(token: string): JwtPayload {
  const jwtSecret = resolveJwtSecret()

  try {
    return jwt.verify(token, jwtSecret) as JwtPayload
  } catch {
    throw new ApiError(401, 'Invalid or expired token')
  }
}

function resolveJwtSecret(): string {
  const config = useRuntimeConfig()
  const jwtSecret = config.jwtSecret || process.env.JWT_SECRET || process.env.NUXT_JWT_SECRET || ''
  if (!jwtSecret) throw new ApiError(500, 'JWT_SECRET is not configured')
  return jwtSecret
}

function resolveJwtExpiresIn(): string {
  const config = useRuntimeConfig()
  return config.jwtExpiresIn || process.env.JWT_EXPIRES_IN || process.env.NUXT_JWT_EXPIRES_IN || '7d'
}

function toPublicUser(user: UserRow): User {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    avatar_url: user.avatar_url,
    created_at: user.created_at?.toISOString?.() ?? String(user.created_at),
  }
}
