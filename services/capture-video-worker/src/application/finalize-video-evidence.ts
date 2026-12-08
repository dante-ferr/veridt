import { createHash, randomUUID } from 'node:crypto'
import { createReadStream } from 'node:fs'
import { rm, stat } from 'node:fs/promises'
import type {
  CaptureExecutedPublisher,
  FailurePublisher,
  RecordedVideo,
  SessionOwner,
  VideoFileUploader,
} from './ports'

export type FinalizeVideoInput = {
  owner: SessionOwner
  startedAt: Date
  finishedAt: Date
  recording: RecordedVideo | null
}

export class FinalizeVideoEvidence {
  constructor(
    private readonly uploader: VideoFileUploader,
    private readonly executedPublisher: CaptureExecutedPublisher,
    private readonly failurePublisher: FailurePublisher,
  ) {}

  async execute(input: FinalizeVideoInput): Promise<'executed' | 'errored'> {
    const { owner, startedAt, finishedAt, recording } = input
    try {
      if (!recording?.videoPath) {
        await this.failurePublisher.errored(owner, 'video_missing')
        return 'errored'
      }

      const info = await stat(recording.videoPath)
      if (info.size <= 0) {
        await this.failurePublisher.errored(owner, 'video_empty')
        return 'errored'
      }

      const sha256 = await hashFileStream(recording.videoPath)
      const objectKey = `records/${owner.recordId}/video.webm`

      await this.uploader.uploadFile({
        objectKey,
        filePath: recording.videoPath,
        contentType: 'video/webm',
        sizeBytes: info.size,
        sha256Hex: sha256,
      })

      await this.executedPublisher.executed({
        owner,
        startedAt,
        finishedAt,
        artifacts: [
          {
            id: randomUUID(),
            kind: 'video',
            filename: 'video.webm',
            mimeType: 'video/webm',
            objectKey,
            sha256,
            sizeBytes: info.size,
          },
        ],
        technicalMetadata: {
          finalUrl: recording.finalUrl,
          browserVersion: recording.browserVersion,
          viewport: recording.viewport,
        },
      })
      return 'executed'
    } catch {
      await this.failurePublisher.errored(owner, 'upload_failed').catch(() => undefined)
      return 'errored'
    } finally {
      if (recording?.tempDir) {
        await rm(recording.tempDir, { recursive: true, force: true }).catch(() => undefined)
      }
    }
  }
}

async function hashFileStream(filePath: string): Promise<string> {
  const hash = createHash('sha256')
  for await (const chunk of createReadStream(filePath)) {
    hash.update(chunk)
  }
  return hash.digest('hex')
}
