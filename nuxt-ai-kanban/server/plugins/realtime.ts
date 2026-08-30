import { createServer, type Server as HttpServer } from 'node:http'
import { initializeRealtime } from '../realtime/socket'
import { realtimeService } from '../realtime/realtime.service'

let realtimeHttpServer: HttpServer | null = null

export default defineNitroPlugin((nitroApp) => {
  const config = useRuntimeConfig()
  const port = Number(config.realtimePort || 3001)

  if (!Number.isFinite(port) || port <= 0) {
    console.warn('[realtime] Invalid REALTIME_PORT; realtime server was not started.')
    return
  }

  realtimeHttpServer = createServer()
  initializeRealtime(realtimeHttpServer)

  realtimeHttpServer.listen(port, () => {
    console.info(`[realtime] Socket.IO server listening on port ${port}`)
  })

  realtimeHttpServer.on('error', (error: NodeJS.ErrnoException) => {
    console.error(`[realtime] Failed to start Socket.IO server on port ${port}: ${error.message}`)
  })

  nitroApp.hooks.hook('close', async () => {
    await realtimeService.getIo()?.close()
    await new Promise<void>((resolve) => {
      if (!realtimeHttpServer?.listening) {
        resolve()
        return
      }
      realtimeHttpServer.close(() => resolve())
    })
    realtimeHttpServer = null
  })
})
