// Development only: creates a throwaway account with records and runs k6 against the local stack.
// Usage: node scripts/run-load-test.mjs
import { execFileSync, spawnSync } from 'node:child_process'
import { randomBytes } from 'node:crypto'

const api = 'http://localhost:8080/v1'
const mail = 'http://localhost:8025/api/v1'
const email = `carga.${Date.now()}@example.test`
const password = randomBytes(18).toString('base64url')

async function post(path, body, headers = {}) {
  const response = await fetch(`${api}${path}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...headers },
    body: JSON.stringify(body),
  })
  if (!response.ok) throw new Error(`${path} answered ${response.status}`)
  return response.json().catch(() => ({}))
}

function cpf() {
  const digits = Array.from({ length: 9 }, () => Math.floor(Math.random() * 10))
  for (let i = 0; i < 2; i++) {
    const sum = digits.reduce((total, digit, index) => total + digit * (digits.length + 1 - index), 0)
    digits.push(sum % 11 < 2 ? 0 : 11 - (sum % 11))
  }
  return digits.join('')
}

async function confirmationToken() {
  for (let attempt = 0; attempt < 30; attempt++) {
    const found = await (await fetch(`${mail}/search?query=${encodeURIComponent(`to:${email}`)}`)).json()
    const id = found.messages?.[0]?.ID
    if (id) {
      const message = await (await fetch(`${mail}/message/${id}`)).json()
      const token = /token=([\w-]+)/.exec(message.Text || message.HTML)?.[1]
      if (token) return token
    }
    await new Promise((resolve) => setTimeout(resolve, 1000))
  }
  throw new Error('The confirmation e-mail did not arrive.')
}

await post('/accounts', {
  profile: 'common_user',
  fullName: 'Teste de Carga',
  email,
  cpf: cpf(),
  password,
  passwordConfirmation: password,
  acceptedTerms: true,
})
await post('/accounts/confirmation', { token: await confirmationToken() })
// The start of a capture reserves a credit, so the account buys a package first.
const { accessToken } = await post('/sessions', { email, password })
const auth = { authorization: `Bearer ${accessToken}` }
const { items: packages } = await (await fetch(`${api}/credit-packages`, { headers: auth })).json()
await post(
  '/credit-orders',
  {
    packageId: packages[0].id,
    billing: {
      fullName: 'Teste de Carga', email, phone: '11999999999', cpf: cpf(), postalCode: '01001000',
      street: 'Praca da Se', number: '1', district: 'Se', city: 'Sao Paulo', state: 'SP',
    },
  },
  auth,
)
for (let i = 0; i < 4; i++) execFileSync('node', ['scripts/publish-test-records.mjs', email], { stdio: 'ignore' })

// All virtual users share one address, so the sign-in limit is lifted while the test runs.
const gateway = (limit) =>
  execFileSync('docker', ['compose', 'up', '-d', '--wait', 'gateway'], { stdio: 'ignore', env: { ...process.env, RATE_LIMIT: limit } })
gateway('100000')

let failed = false
for (const script of ['reference.js', 'start-capture.js']) {
  const result = spawnSync(
    'docker',
    [
      'run', '--rm', '--network', 'veridt_default',
      '-v', `${process.cwd()}/tests/load:/scripts:ro`,
      // Values come from this process, so the password stays off the command line.
      '-e', 'BASE_URL', '-e', 'EMAIL', '-e', 'PASSWORD', '-e', 'USERS', '-e', 'DURATION',
      'grafana/k6:0.55.0', 'run', '--quiet', `/scripts/${script}`,
    ],
    { stdio: 'inherit', env: { ...process.env, BASE_URL: 'http://gateway:8080', EMAIL: email, PASSWORD: password } },
  )
  failed ||= result.status !== 0
}
gateway('20')
process.exit(failed ? 1 : 0)
