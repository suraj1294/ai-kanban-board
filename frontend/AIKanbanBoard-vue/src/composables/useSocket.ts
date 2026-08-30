import { io, Socket } from 'socket.io-client'

let socket: Socket | null = null

/** Lazily create the shared socket connection; auth is handled by httpOnly cookie. */
export const getSocket = (): Socket => {
  if (!socket) {
    socket = io({
      autoConnect: false,
      withCredentials: true,
      transports: ['websocket'],
    })
  }
  return socket
}

export const connectSocket = (): Socket => {
  const s = getSocket()
  if (!s.connected) s.connect()
  return s
}

export const disconnectSocket = (): void => {
  if (socket) socket.disconnect()
}
