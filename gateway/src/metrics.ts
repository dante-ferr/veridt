import { createServer } from 'node:http'

const requests = new Map<string, number>()

export function countRequest(service: string, status: number): void {
  const key = `service="${service}",status="${Math.floor(status / 100)}xx"`
  requests.set(key, (requests.get(key) ?? 0) + 1)
}

export function renderMetrics(): string {
  const lines = [...requests].map(([labels, total]) => `veridt_gateway_requests_total{${labels}} ${total}`)
  return ['# TYPE veridt_gateway_requests_total counter', ...lines, ''].join('\n')
}

// A port of its own, never published, so the numbers stay out of the public entry.
export function serveMetrics(port: number): void {
  createServer((request, response) => {
    if (request.url !== '/metrics') return void response.writeHead(404).end()
    response.writeHead(200, { 'content-type': 'text/plain; version=0.0.4' }).end(renderMetrics())
  }).listen(port, '0.0.0.0')
}
