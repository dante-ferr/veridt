// Reference scenario of ADR-010: 100 users signing in, listing and opening records.
import { check, sleep } from 'k6'
import exec from 'k6/execution'
import http from 'k6/http'

const base = `${__ENV.BASE_URL}/v1`
const users = Number(__ENV.USERS || 100)

export const options = {
  scenarios: {
    reference: {
      executor: 'ramping-vus',
      stages: [
        { duration: '30s', target: users },
        { duration: __ENV.DURATION || '2m', target: users },
        { duration: '10s', target: 0 },
      ],
    },
  },
  thresholds: {
    'http_req_duration{name:login}': ['p(95)<1000'],
    'http_req_duration{name:list}': ['p(95)<1000'],
    'http_req_duration{name:detail}': ['p(95)<1000'],
    checks: ['rate>0.99'],
  },
}

let token

function signIn() {
  // The gateway limits sign-ins per address, so each virtual user gets its own.
  const id = exec.vu.idInTest
  const response = http.post(`${base}/sessions`, JSON.stringify({ email: __ENV.EMAIL, password: __ENV.PASSWORD }), {
    headers: { 'content-type': 'application/json', 'x-forwarded-for': `10.1.${Math.floor(id / 250)}.${id % 250}` },
    tags: { name: 'login' },
  })
  check(response, { 'signed in': (r) => r.status === 200 })
  token = response.status === 200 ? response.json('accessToken') : undefined
}

export default function () {
  // Signs in again every ten rounds, so sign-ins keep happening during the plateau.
  if (!token || exec.vu.iterationInScenario % 10 === 0) signIn()
  if (!token) return sleep(5)
  const auth = { authorization: `Bearer ${token}` }
  const list = http.get(`${base}/records`, { headers: auth, tags: { name: 'list' } })
  check(list, { listed: (r) => r.status === 200 && r.json('items').length > 0 })
  sleep(1 + Math.random() * 2)
  const items = list.status === 200 ? list.json('items') : []
  if (items.length) {
    const { id } = items[Math.floor(Math.random() * items.length)]
    const detail = http.get(`${base}/records/${id}`, { headers: auth, tags: { name: 'detail' } })
    check(detail, { opened: (r) => r.status === 200 })
  }
  sleep(1 + Math.random() * 2)
}
