import type { RecordEvent } from '@veridt/events'

export type AuditEntry = {
  // The event id, so a redelivery is not written twice.
  id: string
  actorId: string
  organizationId: string | null
  recordId: string | null
  action: string
  traceId: string
  detail: Record<string, string>
  occurredAt: Date
}

const actions = {
  RecordCreated: 'record_started',
  CaptureCompleted: 'record_completed',
  CaptureFailed: 'record_failed',
  CaptureCancelled: 'record_cancelled',
} as const

// null: the event is not part of the trail.
export function auditFrom(event: RecordEvent): AuditEntry | null {
  const occurredAt = new Date(event.occurredAt)
  switch (event.type) {
    case 'AuditEventRecorded':
      return { id: event.id, ...event.data, occurredAt }
    case 'RecordCreated':
    case 'CaptureCompleted':
    case 'CaptureFailed':
    case 'CaptureCancelled': {
      const { authorId, organizationId, recordId } = event.data
      return {
        id: event.id,
        actorId: authorId,
        organizationId,
        recordId,
        action: actions[event.type],
        traceId: event.id,
        detail: {},
        occurredAt,
      }
    }
    default:
      return null
  }
}
