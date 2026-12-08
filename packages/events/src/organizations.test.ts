import { describe, expect, it } from 'vitest'
import { emailEvent, identityEvent } from './index'

const invite = {
  type: 'OrganizationInviteRequested',
  version: 1,
  id: '4f0b1a0e-6d2c-4a1e-9b55-0c2a6d9e1f10',
  occurredAt: '2026-12-07T12:00:00.000Z',
  data: {
    inviteId: '4f0b1a0e-6d2c-4a1e-9b55-0c2a6d9e1f11',
    organizationName: 'Escritorio Ribeiro',
    email: 'ana@example.com',
    role: 'employee',
    token: 'a'.repeat(32),
    expiresAt: '2026-12-14T12:00:00.000Z',
  },
}

describe('organization events', () => {
  it('accepts an invite request in the notification and identity unions', () => {
    expect(emailEvent.safeParse(invite).success).toBe(true)
    expect(identityEvent.safeParse(invite).success).toBe(true)
  })

  it('rejects an unknown role', () => {
    expect(emailEvent.safeParse({ ...invite, data: { ...invite.data, role: 'owner' } }).success).toBe(false)
  })

  it('lets identity publish audit events, which notification does not consume', () => {
    const audit = {
      type: 'AuditEventRecorded',
      version: 1,
      id: invite.id,
      occurredAt: invite.occurredAt,
      data: { actorId: 'a', organizationId: 'o', recordId: null, action: 'organization.created', traceId: invite.id, detail: {} },
    }
    expect(identityEvent.safeParse(audit).success).toBe(true)
    expect(emailEvent.safeParse(audit).success).toBe(false)
  })
})
