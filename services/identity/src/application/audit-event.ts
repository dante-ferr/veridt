import { randomUUID } from 'node:crypto'
import type { RecordEvent } from '@veridt/events'

export type AuditEvent = Extract<RecordEvent, { type: 'AuditEventRecorded' }>

export function auditEvent(input: {
  actorId: string
  organizationId: string
  action: string
  detail: Record<string, string>
  now: Date
}): AuditEvent {
  return {
    type: 'AuditEventRecorded',
    version: 1,
    id: randomUUID(),
    occurredAt: input.now.toISOString(),
    data: {
      actorId: input.actorId,
      organizationId: input.organizationId,
      recordId: null,
      action: input.action,
      traceId: randomUUID(),
      detail: input.detail,
    },
  }
}
