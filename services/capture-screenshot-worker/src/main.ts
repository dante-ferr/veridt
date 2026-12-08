import { ProcessScreenshotJob } from './application/process-screenshot-job'
import { DnsUrlGuard } from './infrastructure/dns-url-guard'
import { PlaywrightPageCapturer } from './infrastructure/playwright-page-capturer'
import { RabbitScreenshotWorker } from './infrastructure/rabbit-screenshot-worker'
import { S3ArtifactUploader } from './infrastructure/s3-artifact-uploader'

function required(name: string): string {
  const value = process.env[name]
  if (!value) {
    console.error(JSON.stringify({ msg: 'missing_config', key: name }))
    process.exit(1)
  }
  return value
}

function positiveInt(name: string, fallback: number): number {
  const raw = process.env[name]
  if (!raw) return fallback
  const parsed = Number(raw)
  return Number.isFinite(parsed) && parsed > 0 ? Math.floor(parsed) : fallback
}

async function main(): Promise<void> {
  const rabbit = new RabbitScreenshotWorker(required('RABBIT_URL'))
  const uploader = new S3ArtifactUploader({
    endpoint: required('S3_ENDPOINT'),
    region: process.env.S3_REGION ?? 'us-east-1',
    bucket: required('S3_BUCKET'),
    accessKeyId: required('S3_ACCESS_KEY'),
    secretAccessKey: required('S3_SECRET_KEY'),
  })
  const capturer = new PlaywrightPageCapturer(new DnsUrlGuard(), positiveInt('PAGE_TIMEOUT_MS', 45_000))
  const processor = new ProcessScreenshotJob(rabbit, capturer, uploader, rabbit)

  const shutdown = () => {
    rabbit.stop().finally(() => process.exit(0))
  }
  process.on('SIGINT', shutdown)
  process.on('SIGTERM', shutdown)

  await rabbit.run(processor)
}

main()
