// Start of capture (ADR-010). One at a time: there is a single video browser.
import { check, sleep } from 'k6'
import http from 'k6/http'

const base = `${__ENV.BASE_URL}/v1`

export const options = {
  vus: 1,
  iterations: 10,
  thresholds: { 'http_req_duration{name:start}': ['p(95)<1000'], checks: ['rate>0.99'] },
}

export function setup() {
  const response = http.post(`${base}/sessions`, JSON.stringify({ email: __ENV.EMAIL, password: __ENV.PASSWORD }), {
    headers: { 'content-type': 'application/json' },
  })
  return { token: response.json('accessToken') }
}

export default function ({ token }) {
  const headers = { authorization: `Bearer ${token}`, 'content-type': 'application/json' }
  const body = JSON.stringify({ kind: 'navigation_video', title: 'Teste de carga', url: 'https://example.com/' })
  const started = http.post(`${base}/captures`, body, { headers, tags: { name: 'start' } })
  if (check(started, { started: (r) => r.status === 201 })) {
    http.post(`${base}/captures/${started.json('id')}/cancel`, null, { headers, tags: { name: 'cancel' } })
  }
  // The used browser restarts before the next one (ADR-004).
  sleep(15)
}
