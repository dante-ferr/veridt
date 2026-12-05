import { describe, expect, it } from 'vitest'
import { recordEvent } from './records'

const base = { version: 1, id: '4f0b1a0e-6d2c-4a1e-9b55-0c2a6d9e1f10', occurredAt: '2026-12-05T12:00:00.000Z' }
const owner = { recordId: '4f0b1a0e-6d2c-4a1e-9b55-0c2a6d9e1f11', authorId: 'account', organizationId: null }

describe('record events', () => {
  it('accepts a personal record event', () => {
    const event = { ...base, type: 'CaptureFailed', data: { ...owner, finishedAt: base.occurredAt } }
    expect(recordEvent.safeParse(event).success).toBe(true)
  })

  it('requires the ownership context', () => {
    const { organizationId: _omitted, ...data } = owner
    const event = { ...base, type: 'CaptureFailed', data: { ...data, finishedAt: base.occurredAt } }
    expect(recordEvent.safeParse(event).success).toBe(false)
  })
})
