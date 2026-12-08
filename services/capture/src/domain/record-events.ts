import { randomUUID } from 'node:crypto'
import type { RecordEvent, RecordStatus } from '@veridt/events'
import type { CaptureRecord } from './record'

export type FinalStatus = Extract<RecordStatus, 'completed' | 'failed' | 'cancelled'>

export type CompletedEvidenceSummary = {
  manifestHash: string
  manifestKey?: string
  artifactCount?: number
}

export function recordCreatedEvent(record: CaptureRecord): RecordEvent {
  const { title, url, kind, status } = record
  return {
    type: 'RecordCreated',
    ...envelope(record.startedAt),
    data: { ...owner(record), title, url, kind, status, startedAt: record.startedAt.toISOString() },
  }
}

export function recordFinishedEvent(
  record: CaptureRecord,
  status: FinalStatus,
  at: Date,
  evidence?: CompletedEvidenceSummary,
): RecordEvent {
  const data = { ...owner(record), finishedAt: at.toISOString() }
  if (status === 'failed') return { type: 'CaptureFailed', ...envelope(at), data }
  if (status === 'cancelled') return { type: 'CaptureCancelled', ...envelope(at), data }
  if (!evidence?.manifestHash) {
    throw new Error('Completed capture events require a sealed manifest hash.')
  }
  const { title, url, kind } = record
  return {
    type: 'CaptureCompleted',
    ...envelope(at),
    data: {
      ...data,
      title,
      url,
      kind,
      manifestHash: evidence.manifestHash,
      ...(evidence.manifestKey ? { manifestKey: evidence.manifestKey } : {}),
      ...(evidence.artifactCount !== undefined ? { artifactCount: evidence.artifactCount } : {}),
    },
  }
}

function envelope(at: Date) {
  return { version: 1 as const, id: randomUUID(), occurredAt: at.toISOString() }
}

function owner(record: CaptureRecord) {
  return { recordId: record.id, authorId: record.authorId, organizationId: record.organizationId }
}
