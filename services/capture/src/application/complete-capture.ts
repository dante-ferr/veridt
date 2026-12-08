import type { CaptureExecutedEvent } from '@veridt/events'
import type { TechnicalMetadata } from '../domain/evidence-manifest'
import { finishRecord } from './finish-record'
import type { CaptureStore } from './ports'
import type { SealEvidence } from './seal-evidence'

export type CompleteCaptureOutcome = 'completed' | 'failed' | 'ignored' | 'missing'

export class CompleteCapture {
  constructor(
    private readonly store: CaptureStore,
    private readonly sealEvidence: SealEvidence,
  ) {}

  async execute(event: CaptureExecutedEvent): Promise<CompleteCaptureOutcome> {
    const { data } = event
    const record = await this.store.find(data.recordId)
    if (!record) return 'missing'

    // Idempotent guard: only in_progress records can be sealed and completed.
    if (record.status !== 'in_progress') {
      return 'ignored'
    }

    const sealed = await this.sealEvidence.execute({
      recordId: record.id,
      title: record.title,
      url: record.url,
      kind: record.kind,
      authorId: record.authorId,
      organizationId: record.organizationId,
      startedAt: record.startedAt,
      finishedAt: new Date(data.finishedAt),
      technicalMetadata: (data.technicalMetadata ?? {}) as TechnicalMetadata,
      artifacts: data.artifacts.map((artifact) => ({
        id: artifact.id,
        kind: artifact.kind,
        filename: artifact.filename,
        mimeType: artifact.mimeType,
        objectKey: artifact.objectKey,
        expectedSha256: artifact.sha256,
        expectedSizeBytes: artifact.sizeBytes,
      })),
    })

    if (!sealed.ok) {
      const failed = await finishRecord(this.store, record, 'failed')
      return failed === 'finished' ? 'failed' : 'ignored'
    }

    const finished = await finishRecord(
      this.store,
      record,
      'completed',
      {
        manifestHash: sealed.manifestSha256,
        manifestKey: sealed.manifestKey,
        artifactCount: sealed.artifactCount,
      },
      sealed.signedAt,
    )
    return finished === 'finished' ? 'completed' : 'ignored'
  }
}
