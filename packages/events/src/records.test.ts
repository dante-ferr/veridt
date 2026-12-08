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

  it('accepts CaptureExecuted with captured artifacts and CaptureCompleted with evidence fields', () => {
    const executed = {
      ...base,
      type: 'CaptureExecuted',
      data: {
        ...owner,
        startedAt: base.occurredAt,
        finishedAt: base.occurredAt,
        artifacts: [
          {
            id: 'art-1',
            kind: 'screenshot',
            filename: 'screenshot.png',
            mimeType: 'image/png',
            objectKey: 'records/1/screenshot.png',
            sha256: 'a'.repeat(64),
            sizeBytes: 1234,
          },
        ],
      },
    }
    const completed = {
      ...base,
      type: 'CaptureCompleted',
      data: {
        ...owner,
        title: 'Example',
        url: 'https://example.com/',
        kind: 'screenshot',
        finishedAt: base.occurredAt,
        manifestHash: 'b'.repeat(64),
        manifestKey: 'records/1/manifest.json',
        artifactCount: 1,
      },
    }
    expect(recordEvent.safeParse(executed).success).toBe(true)
    expect(recordEvent.safeParse(completed).success).toBe(true)
  })
})
