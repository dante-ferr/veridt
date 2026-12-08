import { describe, expect, it } from 'vitest'
import { auditFrom } from './audit-entry'

const envelope = { version: 1 as const, id: 'event', occurredAt: '2026-12-05T12:00:00.000Z' }

describe('auditFrom', () => {
  it('derives an entry from a capture event', () => {
    const data = { recordId: 'record', authorId: 'account', organizationId: 'org', finishedAt: envelope.occurredAt }
    expect(auditFrom({ ...envelope, type: 'CaptureFailed', data })).toMatchObject({
      id: 'event',
      actorId: 'account',
      organizationId: 'org',
      action: 'record_failed',
    })
  })

  it('keeps what an audit event says', () => {
    const data = { actorId: 'account', organizationId: null, recordId: null, action: 'typed', traceId: 'trace', detail: {} }
    expect(auditFrom({ ...envelope, type: 'AuditEventRecorded', data })).toMatchObject({ action: 'typed', traceId: 'trace' })
  })

  it('ignores worker messages', () => {
    const data = { recordId: 'record', authorId: 'account', organizationId: null, reason: 'timeout' }
    expect(auditFrom({ ...envelope, type: 'CaptureErrored', data })).toBeNull()
  })
})
