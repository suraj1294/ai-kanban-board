import type { Socket } from 'socket.io-client'

interface PresenceUser {
  id: string
  name?: string
}

interface JoinAck {
  ok: boolean
  error?: string
  users?: PresenceUser[]
}

export function useRealtime() {
  const socket = useState<Socket | null>('realtime:socket', () => null)
  const connected = useState<boolean>('realtime:connected', () => false)
  const connecting = useState<boolean>('realtime:connecting', () => false)
  const lastError = useState<string | null>('realtime:error', () => null)

  async function connect(): Promise<Socket | null> {
    if (import.meta.server) return null
    if (socket.value) return socket.value
    if (connecting.value) return socket.value

    connecting.value = true
    lastError.value = null

    try {
      const { io } = await import('socket.io-client')
      const config = useRuntimeConfig()
      const fallbackUrl = `${window.location.protocol}//${window.location.hostname}:3001`
      const client = io(config.public.realtimeUrl || fallbackUrl, {
        withCredentials: true,
        transports: ['websocket'],
      })

      client.on('connect', () => {
        connected.value = true
        lastError.value = null
      })

      client.on('disconnect', () => {
        connected.value = false
      })

      client.on('connect_error', (error) => {
        connected.value = false
        lastError.value = error.message || 'Realtime connection failed'
      })

      socket.value = client
      return client
    } finally {
      connecting.value = false
    }
  }

  async function joinBoard(boardId: string): Promise<JoinAck> {
    const client = await connect()
    if (!client) return { ok: false, error: 'Realtime is unavailable during server rendering' }
    if (!boardId) return { ok: false, error: 'Board ID is required' }

    return new Promise((resolve) => {
      client.timeout(5000).emit('board:join', boardId, (error: Error | null, response?: JoinAck) => {
        if (error) {
          resolve({ ok: false, error: 'Realtime board join timed out' })
          return
        }
        resolve(response ?? { ok: true })
      })
    })
  }

  async function leaveBoard(boardId: string): Promise<JoinAck> {
    const client = socket.value
    if (!client || !boardId) return { ok: true }

    return new Promise((resolve) => {
      client.timeout(5000).emit('board:leave', boardId, (error: Error | null, response?: JoinAck) => {
        if (error) {
          resolve({ ok: false, error: 'Realtime board leave timed out' })
          return
        }
        resolve(response ?? { ok: true })
      })
    })
  }

  function disconnect() {
    socket.value?.removeAllListeners()
    socket.value?.disconnect()
    socket.value = null
    connected.value = false
    connecting.value = false
    lastError.value = null
  }

  return {
    socket,
    connected: readonly(connected),
    connecting: readonly(connecting),
    lastError: readonly(lastError),
    connect,
    joinBoard,
    leaveBoard,
    disconnect,
  }
}
