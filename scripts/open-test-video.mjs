// Development only: stands in for the capture service, which does not start records yet.
// Usage: node scripts/open-test-video.mjs <account e-mail> [site address]
import { execFileSync } from 'node:child_process'
import { randomUUID } from 'node:crypto'

const [email, url = 'https://example.com/'] = process.argv.slice(2).map((value) => value || undefined)
if (!email) fail('Informe o e-mail de uma conta: make test-video EMAIL=voce@exemplo.com URL=https://exemplo.com')

function compose(args, input) {
  return execFileSync('docker', ['compose', 'exec', '-T', ...args], { input, encoding: 'utf8' }).trim()
}

function fail(message) {
  console.error(message)
  process.exit(1)
}

const authorId = compose(
  ['postgres', 'psql', '-U', 'veridt', '-d', 'veridt', '-tA', '-v', `email=${email.trim().toLowerCase()}`],
  "SELECT id FROM identity.accounts WHERE email = :'email';",
)
if (!authorId) fail(`Nenhuma conta com o e-mail ${email}.`)

const recordId = randomUUID()
const title = 'Navegação de teste'
const open = `
const body = require('fs').readFileSync(0, 'utf8')
fetch('http://127.0.0.1:3010/dev/sessions', { method: 'POST', body }).then((r) => console.log(r.status))
`
const status = compose(
  ['capture-video-worker', 'node', '-e', open],
  JSON.stringify({ recordId, accountId: authorId, organizationId: null, url, title }),
)
if (status === '409') fail('O navegador está em uso. Saia da sessão aberta ou rode: docker compose restart capture-video-worker')
if (status !== '201') fail('Não foi possível abrir o navegador. O endereço precisa ser público (http ou https).')

const now = new Date().toISOString()
const event = {
  type: 'RecordCreated',
  version: 1,
  id: randomUUID(),
  occurredAt: now,
  data: { recordId, authorId, organizationId: null, title, url, kind: 'navigation_video', status: 'in_progress', startedAt: now },
}
const publish = `
const amqp = require('amqplib')
const event = JSON.parse(require('fs').readFileSync(0, 'utf8'))
;(async () => {
  const connection = await amqp.connect(process.env.RABBIT_URL)
  const channel = await connection.createConfirmChannel()
  channel.publish('veridt.events', event.type, Buffer.from(JSON.stringify(event)), { persistent: true })
  await channel.waitForConfirms()
  await connection.close()
})()
`
compose(['-w', '/app/services/records', 'records', 'node', '-e', publish], JSON.stringify(event))
console.log(`Abra, logado como ${email}:\nhttp://localhost:5173/records/${recordId}/session`)
