import { createHash, randomUUID } from 'node:crypto'
import type {
  ArtifactUploader,
  CaptureCoordinator,
  CaptureEventPublisher,
  PageCapturer,
  ScreenshotJob,
} from './ports'

export class CaptureBlockedError extends Error {
  constructor(message = 'Address blocked by SSRF policy.') {
    super(message)
    this.name = 'CaptureBlockedError'
  }
}

export class CaptureTimeoutError extends Error {
  constructor(message = 'Page capture timed out.') {
    super(message)
    this.name = 'CaptureTimeoutError'
  }
}

export type ProcessOutcome = 'executed' | 'skipped' | 'errored'

export class ProcessScreenshotJob {
  constructor(
    private readonly coordinator: CaptureCoordinator,
    private readonly capturer: PageCapturer,
    private readonly uploader: ArtifactUploader,
    private readonly events: CaptureEventPublisher,
  ) {}

  async execute(job: ScreenshotJob): Promise<ProcessOutcome> {
    const authorized = await this.coordinator.authorizeStart(job.recordId)
    if (!authorized) return 'skipped'

    const owner = {
      recordId: job.recordId,
      authorId: job.authorId,
      organizationId: job.organizationId,
    }

    try {
      const captured = await this.capturer.capture(job.url)
      const sha256 = createHash('sha256').update(captured.screenshotPng).digest('hex')
      const objectKey = `records/${job.recordId}/screenshot.png`

      await this.uploader.upload({
        objectKey,
        body: captured.screenshotPng,
        contentType: 'image/png',
        sha256Hex: sha256,
      })

      await this.events.publishExecuted({
        owner,
        startedAt: captured.startedAt,
        finishedAt: captured.finishedAt,
        artifacts: [
          {
            id: randomUUID(),
            kind: 'screenshot',
            filename: 'screenshot.png',
            mimeType: 'image/png',
            objectKey,
            sha256,
            sizeBytes: captured.screenshotPng.byteLength,
          },
        ],
        technicalMetadata: captured.technicalMetadata,
      })
      return 'executed'
    } catch (error: unknown) {
      await this.events.publishErrored(owner, reasonFor(error))
      return 'errored'
    }
  }
}

function reasonFor(error: unknown): string {
  if (error instanceof CaptureBlockedError) return 'blocked_address'
  if (error instanceof CaptureTimeoutError) return 'timeout'
  if (error instanceof Error && /timeout/i.test(error.message)) return 'timeout'
  return 'capture_failed'
}
