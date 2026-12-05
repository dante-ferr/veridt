import type { Server } from 'node:http'
import { WebSocket, WebSocketServer } from 'ws'

const path = /^\/v1\/captures\/([0-9a-f-]{36})\/session$/

// The token arrives in the first message, never in the address.
export function attachVideoProxy(server: Server, workerUrl: string, verify: (token: string) => Promise<unknown>): void {
  const sockets = new WebSocketServer({ noServer: true, maxPayload: 16_384 })
  server.on('upgrade', (request, socket, head) => {
    const recordId = path.exec(request.url ?? '')?.[1]
    if (!recordId) {
      socket.destroy()
      return
    }
    sockets.handleUpgrade(request, socket, head, (client) => relay(client, new URL(`/sessions/${recordId}`, workerUrl), verify))
  })
}

function relay(client: WebSocket, target: URL, verify: (token: string) => Promise<unknown>): void {
  target.protocol = 'ws:'
  const refuse = (reason: string) => {
    client.send(JSON.stringify({ type: 'end', reason }))
    client.close()
  }
  const timeout = setTimeout(() => client.close(), 5000)
  client.once('message', (raw) => {
    clearTimeout(timeout)
    const first = raw.toString()
    const pending: string[] = []
    const keep = (data: unknown) => pending.push(String(data))
    client.on('message', keep)
    Promise.resolve()
      .then(() => verify(String((JSON.parse(first) as { token?: unknown }).token)))
      .then(() => {
        if (client.readyState !== WebSocket.OPEN) return
        const upstream = new WebSocket(target, { handshakeTimeout: 5000 })
        upstream.on('open', () => {
          client.off('message', keep)
          upstream.send(first)
          for (const message of pending) upstream.send(message)
          client.on('message', (data) => upstream.send(data.toString()))
        })
        upstream.on('message', (data) => client.send(data.toString()))
        upstream.on('close', () => client.close())
        upstream.on('error', () => refuse('unavailable'))
        client.on('close', () => upstream.close())
      })
      .catch(() => refuse('unauthenticated'))
  })
}
