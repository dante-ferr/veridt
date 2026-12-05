import type { RecordEvent, RecordKind, RecordStatus } from '@veridt/events'

export type RecordSummary = {
  id: string
  title: string
  url: string
  kind: RecordKind
  status: RecordStatus
  authorId: string
  // null only in copies created before the event carried it.
  authorName: string | null
  organizationId: string | null
  startedAt: Date
  finishedAt: Date | null
}

// A record has a single kind, and only a completed one has its file.
export function fileCounts({ kind, status }: Pick<RecordSummary, 'kind' | 'status'>) {
  const files = status === 'completed' ? 1 : 0
  return { imageCount: kind === 'screenshot' ? files : 0, videoCount: kind === 'navigation_video' ? files : 0 }
}

export type RecordChange =
  | { type: 'create'; record: RecordSummary }
  | { type: 'finish'; recordId: string; status: RecordStatus; finishedAt: Date }

// null: the event does not change the read copy.
export function changeFrom(event: RecordEvent): RecordChange | null {
  switch (event.type) {
    case 'RecordCreated': {
      const { recordId, startedAt, ...data } = event.data
      return { type: 'create', record: { id: recordId, ...data, startedAt: new Date(startedAt), finishedAt: null } }
    }
    case 'CaptureCompleted':
      return finish(event.data, 'completed')
    case 'CaptureFailed':
      return finish(event.data, 'failed')
    case 'CaptureCancelled':
      return finish(event.data, 'cancelled')
    default:
      return null
  }
}

function finish(data: { recordId: string; finishedAt: string }, status: RecordStatus): RecordChange {
  return { type: 'finish', recordId: data.recordId, status, finishedAt: new Date(data.finishedAt) }
}
