import { rm } from 'node:fs/promises'
import { remoteJwks, verifyAccessToken } from '@veridt/auth'
import { buildServer } from './api/server'
import { FinalizeVideoEvidence } from './application/finalize-video-evidence'
import type { RecordedVideo } from './application/ports'
import { VideoSession, type EndReason, type SessionInfo } from './application/video-session'
import { PlaywrightBrowser } from './infrastructure/playwright-browser'
import { takeOneRequest } from './infrastructure/rabbit-control'
import { RabbitEvents } from './infrastructure/rabbit-events'
import { S3VideoUploader } from './infrastructure/s3-video-uploader'

const sessionLimitMs = 15 * 60_000
// Docker doubles the restart delay of a container that lived under 10 s.
const minimumLifeMs = 11_000

const keys = remoteJwks(required('JWKS_URL'))
const issuer = process.env.JWT_ISSUER ?? 'veridt-identity'
const audience = process.env.JWT_AUDIENCE ?? 'veridt'
const rabbitUrl = required('RABBIT_URL')
const events = new RabbitEvents(rabbitUrl)
const uploader = new S3VideoUploader({
  endpoint: required('S3_ENDPOINT'),
  region: process.env.S3_REGION ?? 'us-east-1',
  bucket: required('S3_BUCKET'),
  accessKeyId: required('S3_ACCESS_KEY'),
  secretAccessKey: required('S3_SECRET_KEY'),
})
const finalizeVideo = new FinalizeVideoEvidence(uploader, events, events)
let session: VideoSession | null = null

// A used worker is discarded only after evidence upload and broker confirms complete (ADR-004).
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
  let opened: VideoSession | null = null
  const ended = async (reason: EndReason, recording: RecordedVideo | null): Promise<void> => {
    try {
      if (started && reason === 'concluded') {
        const outcome = await finalizeVideo.execute({
          owner: info,
          startedAt: opened?.startedAt ?? new Date(),
          finishedAt: new Date(),
          recording,
        })
        console.log(JSON.stringify({ msg: 'video_finalized', recordId: info.recordId, outcome }))
        return
      }
      if (recording?.tempDir) {
        await rm(recording.tempDir, { recursive: true, force: true }).catch(() => undefined)
      }
      // A browser that never opened has no record to fail; cancelled is already handled by capture.
      const lost = started && reason !== 'concluded' && reason !== 'cancelled'
      if (lost) {
        await events.errored(info, reason).catch(() => {
          console.log(JSON.stringify({ msg: 'report_failed', recordId: info.recordId }))
        })
      }
    } finally {
      discard()
    }
  }
  opened = new VideoSession(info, new PlaywrightBrowser(info.recordId), events, sessionLimitMs, ended)
  session = opened
  await opened.start().catch(async (error: unknown) => {
    await opened!.end('browser_failed')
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
