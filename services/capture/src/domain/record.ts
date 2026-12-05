import type { RecordKind, RecordStatus } from '@veridt/events'

export type CaptureRecord = {
  id: string
  title: string
  url: string
  kind: RecordKind
  status: RecordStatus
  authorId: string
  organizationId: string | null
  startedAt: Date
  finishedAt: Date | null
}

const transitions: Record<RecordStatus, RecordStatus[]> = {
  queued: ['in_progress', 'failed', 'cancelled'],
  in_progress: ['completed', 'failed', 'cancelled'],
  completed: [],
  failed: [],
  cancelled: [],
}

export function initialStatus(kind: RecordKind): RecordStatus {
  return kind === 'screenshot' ? 'queued' : 'in_progress'
}

export function canTransition(from: RecordStatus, to: RecordStatus): boolean {
  return transitions[from].includes(to)
}
