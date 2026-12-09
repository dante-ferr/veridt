import { createServer, type IncomingMessage } from 'node:http'
import { WebSocketServer, type WebSocket } from 'ws'
import type { VideoSession } from '../application/video-session'
import { parseCommand } from '../domain/command'

export type ServerOptions = {
  current: () => VideoSession | null
  // The gateway checks the token and tells the worker who was verified; only gateways may call.
  isGateway: (address: string | undefined) => Promise<boolean>
}

export function buildServer({ current, isGateway }: ServerOptions) {
  const server = createServer((request, response) => {
    response.writeHead(request.url === '/health' ? 200 : 404).end()
  })

  const sockets = new WebSocketServer({
    server,
    maxPayload: 16_384,
    // Refused before opening, so the gateway can try the next worker of the pool.
    verifyClient: ({ req }: { req: IncomingMessage }, accept: (allowed: boolean) => void) => {
      const session = current()
      const holds = session !== null && req.url === `/sessions/${session.info.recordId}`
      // Another owner's session is reported as missing.
      const owner = session?.info.accountId === req.headers['x-verified-account']
      if (!holds || !owner) return accept(false)
      isGateway(req.socket.remoteAddress).then(accept, () => accept(false))
    },
  })
  sockets.on('connection', (socket) => {
    attach(socket).catch(() => refuse(socket, 'unavailable'))
  })

  async function attach(socket: WebSocket): Promise<void> {
    const session = current()
    if (!session) return refuse(socket, 'not_found')
    const connected = session.connect({
      frame: (frame, pages) => send(socket, { type: 'frame', ...frame, pages }),
      end: (reason) => refuse(socket, reason),
    })
    if (!connected) return refuse(socket, 'busy')
    const { title, url } = session.info
    send(socket, { type: 'ready', title, url, startedAt: session.startedAt.toISOString() })
    socket.on('message', (raw) => {
      const command = parseCommand(raw.toString())
      if (!command) return
      session
        .run(command)
        .then((cursor) => {
          if (cursor) send(socket, { type: 'cursor', cursor })
        })
        .catch(() => console.log(JSON.stringify({ msg: 'command_failed', type: command.type })))
    })
    // ADR-005: a lost connection interrupts the capture.
    socket.on('close', () => void session.end('disconnected'))
    if (socket.readyState !== socket.OPEN) void session.end('disconnected')
  }

  return server
}

function send(socket: WebSocket, message: object): void {
  if (socket.readyState === socket.OPEN) socket.send(JSON.stringify(message))
}

function refuse(socket: WebSocket, reason: string): void {
  send(socket, { type: 'end', reason })
  socket.close()
}
