import { createServer, type IncomingMessage } from 'node:http'
import { WebSocketServer, type WebSocket } from 'ws'
import type { VideoSession } from '../application/video-session'
import { parseCommand } from '../domain/command'

export type ServerOptions = {
  verify: (token: string) => Promise<{ sub: string }>
  current: () => VideoSession | null
}

export function buildServer({ verify, current }: ServerOptions) {
  const server = createServer((request, response) => {
    response.writeHead(request.url === '/health' ? 200 : 404).end()
  })

  const sockets = new WebSocketServer({
    server,
    maxPayload: 16_384,
    // Refused before opening, so the gateway can try the next worker of the pool.
    verifyClient: ({ req }: { req: IncomingMessage }) => {
      const recordId = current()?.info.recordId
      return recordId !== undefined && req.url === `/sessions/${recordId}`
    },
  })
  sockets.on('connection', (socket, request) => {
    const recordId = /^\/sessions\/([0-9a-f-]{36})$/.exec(request.url ?? '')?.[1]
    const timeout = setTimeout(() => socket.close(), 5000)
    socket.once('message', (raw) => {
      clearTimeout(timeout)
      attach(socket, recordId, raw.toString()).catch(() => refuse(socket, 'unauthenticated'))
    })
  })

  async function attach(socket: WebSocket, recordId: string | undefined, first: string): Promise<void> {
    const { sub } = await verify(String((JSON.parse(first) as { token?: unknown }).token))
    const session = current()
    // Another owner's session is reported as missing.
    if (!session || session.info.recordId !== recordId || session.info.accountId !== sub) return refuse(socket, 'not_found')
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
