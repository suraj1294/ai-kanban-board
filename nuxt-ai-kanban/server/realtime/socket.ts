import type { IncomingHttpHeaders } from 'node:http'
import type { Server as HttpServer } from 'node:http'
import jwt from 'jsonwebtoken'
import { Server, type Socket } from 'socket.io'
import { realtimeService } from './realtime.service'

interface JwtPayload {
  id: string
  name: string
  email: string
}

interface AuthenticatedSocket extends Socket {
  data: {
    user?: JwtPayload
  }
}

interface ServerWithRealtime extends HttpServer {
  __kanbanRealtime?: Server
}

type PresenceUser = { id: string; name: string }
type Ack = (response: { ok: boolean; error?: string; users?: PresenceUser[] }) => void

export function initializeRealtime(server: HttpServer): Server {
  const existing = (server as ServerWithRealtime).__kanbanRealtime
  if (existing) return existing

  const io = new Server(server, {
    cors: {
      origin: true,
      credentials: true,
    },
  })

  io.use((socket: AuthenticatedSocket, next) => {
    try {
      const token = getSocketToken(socket.handshake.headers)
      if (!token) return next(new Error('Authentication required'))

      const jwtSecret = resolveJwtSecret()
      if (!jwtSecret) return next(new Error('JWT_SECRET is not configured'))

      const decoded = jwt.verify(token, jwtSecret) as JwtPayload
      socket.data.user = {
        id: decoded.id,
        name: decoded.name,
        email: decoded.email,
      }
      next()
    } catch {
      next(new Error('Invalid token'))
    }
  })

  io.on('connection', (socket: AuthenticatedSocket) => {
    const user = socket.data.user
    if (user) socket.join(realtimeService.userRoom(user.id))

    socket.on('board:join', async (boardId: string, ack?: Ack) => {
      try {
        const currentUser = socket.data.user
        if (!currentUser) return ack?.({ ok: false, error: 'Authentication required' })
        if (!boardId) return ack?.({ ok: false, error: 'Board ID is required' })

        const hasAccess = await realtimeService.userCanAccessBoard(currentUser.id, boardId)
        if (!hasAccess) return ack?.({ ok: false, error: 'No access to this board' })

        const room = realtimeService.boardRoom(boardId)
        await socket.join(room)

        socket.to(room).emit('presence:join', {
          boardId,
          user: { id: currentUser.id, name: currentUser.name },
        })
        const users = await emitBoardPresenceSync(io, room, boardId)
        ack?.({ ok: true, users })
      } catch {
        ack?.({ ok: false, error: 'Failed to join board' })
      }
    })

    socket.on('board:leave', async (boardId: string, ack?: Ack) => {
      const currentUser = socket.data.user
      if (!currentUser || !boardId) return ack?.({ ok: false, error: 'Board ID is required' })

      const room = realtimeService.boardRoom(boardId)
      await socket.leave(room)
      socket.to(room).emit('presence:leave', {
        boardId,
        user: { id: currentUser.id, name: currentUser.name },
      })
      await emitBoardPresenceSync(io, room, boardId)
      ack?.({ ok: true })
    })

    socket.on('presence:cursor', (payload: { boardId?: string; x?: number; y?: number }) => {
      const currentUser = socket.data.user
      if (!currentUser || !payload?.boardId) return

      socket.to(realtimeService.boardRoom(payload.boardId)).emit('presence:cursor', {
        boardId: payload.boardId,
        user: { id: currentUser.id, name: currentUser.name },
        x: Number(payload.x) || 0,
        y: Number(payload.y) || 0,
      })
    })

    socket.on('disconnecting', () => {
      const currentUser = socket.data.user
      if (!currentUser) return

      const boardRooms = [...socket.rooms].filter((room) => room.startsWith('board:'))
      for (const room of boardRooms) {
        socket.to(room).emit('presence:leave', {
          boardId: room.slice('board:'.length),
          user: { id: currentUser.id, name: currentUser.name },
        })
      }

      setTimeout(() => {
        for (const room of boardRooms) {
          void emitBoardPresenceSync(io, room, room.slice('board:'.length))
        }
      }, 0)
    })
  })

  ;(server as ServerWithRealtime).__kanbanRealtime = io
  realtimeService.setIo(io)
  return io
}

async function emitBoardPresenceSync(io: Server, room: string, boardId: string): Promise<PresenceUser[]> {
  const sockets = await io.in(room).fetchSockets()
  const seen = new Set<string>()
  const users: PresenceUser[] = []

  for (const viewerSocket of sockets) {
    const viewer = (viewerSocket.data as { user?: JwtPayload }).user
    if (!viewer || seen.has(viewer.id)) continue
    seen.add(viewer.id)
    users.push({ id: viewer.id, name: viewer.name })
  }

  io.to(room).emit('presence:sync', { boardId, users })
  return users
}

function getSocketToken(headers: IncomingHttpHeaders): string | null {
  const cookieHeader = headers.cookie
  if (!cookieHeader) return null

  const config = useRuntimeConfig()
  const cookieName = config.cookieName || process.env.COOKIE_NAME || process.env.NUXT_COOKIE_NAME || 'kanban_token'
  const cookies = parseCookieHeader(cookieHeader)
  return cookies[cookieName] || null
}

function resolveJwtSecret(): string {
  const config = useRuntimeConfig()
  return config.jwtSecret || process.env.JWT_SECRET || process.env.NUXT_JWT_SECRET || ''
}

function parseCookieHeader(cookieHeader: string): Record<string, string> {
  return cookieHeader.split(';').reduce<Record<string, string>>((cookies, part) => {
    const separatorIndex = part.indexOf('=')
    if (separatorIndex === -1) return cookies

    const key = part.slice(0, separatorIndex).trim()
    const value = part.slice(separatorIndex + 1).trim()
    if (!key) return cookies

    try {
      cookies[key] = decodeURIComponent(value)
    } catch {
      cookies[key] = value
    }

    return cookies
  }, {})
}
