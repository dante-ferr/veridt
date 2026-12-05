// Development only: stands in for the capture service, which does not publish events yet.
// Usage: node scripts/publish-test-records.mjs <account e-mail>
import { execFileSync } from 'node:child_process'
import { randomUUID } from 'node:crypto'

const email = process.argv[2]
if (!email) fail('Informe o e-mail de uma conta: make test-records EMAIL=voce@exemplo.com')

function compose(args, input) {
  return execFileSync('docker', ['compose', 'exec', '-T', ...args], { input, encoding: 'utf8' }).trim()
}

function fail(message) {
  console.error(message)
  process.exit(1)
}

const account = compose(
  ['postgres', 'psql', '-U', 'veridt', '-d', 'veridt', '-tA', '-v', `email=${email.trim().toLowerCase()}`],
  "SELECT json_build_object('id', id, 'name', full_name) FROM identity.accounts WHERE email = :'email';",
)
if (!account) fail(`Nenhuma conta com o e-mail ${email}.`)
const { id: authorId, name: authorName } = JSON.parse(account)

const minutesAgo = (minutes) => new Date(Date.now() - minutes * 60_000).toISOString()
const event = (type, data) => ({ type, version: 1, id: randomUUID(), occurredAt: new Date().toISOString(), data })

const samples = [
  { title: 'Anúncio em loja virtual', kind: 'screenshot', minutes: 180, end: 'CaptureCompleted' },
  { title: 'Publicação em rede social', kind: 'navigation_video', minutes: 120, end: 'CaptureFailed' },
  { title: 'Página de notícia', kind: 'screenshot', minutes: 60, end: 'CaptureCancelled' },
  { title: 'Conversa em fórum', kind: 'navigation_video', minutes: 10, end: null },
  { title: 'Perfil de vendedor', kind: 'screenshot', minutes: 1, end: null },
]

const events = samples.flatMap(({ title, kind, minutes, end }) => {
  const owner = { recordId: randomUUID(), authorId, organizationId: null }
  const url = 'https://example.com/'
  const status = kind === 'screenshot' ? 'queued' : 'in_progress'
  const created = event('RecordCreated', { ...owner, title, url, kind, status, authorName, startedAt: minutesAgo(minutes) })
  if (!end) return [created]
  const finishedAt = minutesAgo(minutes - 1)
  const extra = end === 'CaptureCompleted' ? { title, url, kind, manifestHash: 'a'.repeat(64) } : {}
  return [created, event(end, { ...owner, ...extra, finishedAt })]
})

const publisher = `
const amqp = require('amqplib')
const events = JSON.parse(require('fs').readFileSync(0, 'utf8'))
;(async () => {
  const connection = await amqp.connect(process.env.RABBIT_URL)
  const channel = await connection.createConfirmChannel()
  for (const event of events)
    channel.publish('veridt.events', event.type, Buffer.from(JSON.stringify(event)), { persistent: true })
  await channel.waitForConfirms()
  await connection.close()
})()
`
compose(['-w', '/app/services/records', 'records', 'node', '-e', publisher], JSON.stringify(events))
console.log(`${samples.length} registros de teste publicados para ${email}.`)
