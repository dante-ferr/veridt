import { remoteJwks, verifyAccessToken } from '@veridt/auth'
import { buildServer } from './api/server'
import { VideoSession, type SessionInfo } from './application/video-session'
import { PlaywrightBrowser } from './infrastructure/playwright-browser'
import { RabbitAudit } from './infrastructure/rabbit-audit'

const sessionLimitMs = 15 * 60_000

const keys = remoteJwks(required('JWKS_URL'))
const issuer = process.env.JWT_ISSUER ?? 'veridt-identity'
const audience = process.env.JWT_AUDIENCE ?? 'veridt'
const audit = new RabbitAudit(required('RABBIT_URL'))
let session: VideoSession | null = null

// A used worker is discarded: the process exits and the container starts clean (ADR-004).
function discard(): void {
  setTimeout(() => {
    audit
      .flush()
      .catch(() => undefined)
      .finally(() => process.exit(0))
  }, 1000)
}

async function openSession(info: SessionInfo): Promise<boolean> {
  if (session) return false
  const opened = new VideoSession(info, new PlaywrightBrowser(), audit, sessionLimitMs, discard)
  session = opened
  await opened.start().catch(async (error: unknown) => {
    await opened.end('browser_failed')
    throw error
  })
  console.log(JSON.stringify({ msg: 'session_opened', recordId: info.recordId }))
  return true
}

buildServer({
  verify: (token) => verifyAccessToken(token, keys, { issuer, audience }),
  current: () => session,
  openDevSession: process.env.VIDEO_DEV_SESSIONS === 'true' ? openSession : undefined,
}).listen(3010, '0.0.0.0', () => console.log(JSON.stringify({ msg: 'service_ready', service: 'capture-video-worker' })))

function required(name: string): string {
  const value = process.env[name]
  if (!value) {
    console.error(JSON.stringify({ msg: 'missing_config', key: name }))
    process.exit(1)
  }
  return value
}
