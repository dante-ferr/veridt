import { remoteJwks, verifyAccessToken } from '@veridt/auth'
import { buildServer } from './api/server'
import { VideoSession, type EndReason, type SessionInfo } from './application/video-session'
import { PlaywrightBrowser } from './infrastructure/playwright-browser'
import { takeOneRequest } from './infrastructure/rabbit-control'
import { RabbitEvents } from './infrastructure/rabbit-events'

const sessionLimitMs = 15 * 60_000
// Docker doubles the restart delay of a container that lived under 10 s.
const minimumLifeMs = 11_000

const keys = remoteJwks(required('JWKS_URL'))
const issuer = process.env.JWT_ISSUER ?? 'veridt-identity'
const audience = process.env.JWT_AUDIENCE ?? 'veridt'
const rabbitUrl = required('RABBIT_URL')
const events = new RabbitEvents(rabbitUrl)
let session: VideoSession | null = null

// A used worker is discarded: the process exits and the container starts clean (ADR-004).
function discard(): void {
  const wait = Math.max(1000, minimumLifeMs - process.uptime() * 1000)
  setTimeout(() => {
    events
      .flush()
      .catch(() => undefined)
      .finally(() => process.exit(0))
  }, wait)
}

async function openSession(info: SessionInfo): Promise<void> {
  let started = false
  const ended = (reason: EndReason) => {
    // Concluding and cancelling come from the capture service, which already knows.
    // A browser that never opened has no record to fail.
    const lost = started && reason !== 'concluded' && reason !== 'cancelled'
    const report = lost ? events.errored(info, reason) : Promise.resolve()
    report.catch(() => console.log(JSON.stringify({ msg: 'report_failed', recordId: info.recordId }))).finally(discard)
  }
  const opened = new VideoSession(info, new PlaywrightBrowser(), events, sessionLimitMs, ended)
  session = opened
  await opened.start().catch(async (error: unknown) => {
    await opened.end('browser_failed')
    throw error
  })
  started = true
  console.log(JSON.stringify({ msg: 'session_opened', recordId: info.recordId }))
}

buildServer({
  verify: (token) => verifyAccessToken(token, keys, { issuer, audience }),
  current: () => session,
}).listen(3010, '0.0.0.0', () => console.log(JSON.stringify({ msg: 'service_ready', service: 'capture-video-worker' })))

takeOneRequest(rabbitUrl, {
  open: openSession,
  close: (reason) => void session?.end(reason),
}).catch(() => process.exit(1))

function required(name: string): string {
  const value = process.env[name]
  if (!value) {
    console.error(JSON.stringify({ msg: 'missing_config', key: name }))
    process.exit(1)
  }
  return value
}
