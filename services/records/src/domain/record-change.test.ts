import { describe, expect, it } from 'vitest'
import type { RecordEvent } from '@veridt/events'
import { changeFrom, fileCounts } from './record-change'

const envelope = { version: 1 as const, id: 'event', occurredAt: '2026-12-05T12:00:00.000Z' }
const owner = { recordId: 'record', authorId: 'account', organizationId: null }

describe('changeFrom', () => {
  it('creates the copy from RecordCreated', () => {
    const change = changeFrom({
      ...envelope,
      type: 'RecordCreated',
      data: { ...owner, title: 'Title', url: 'https://example.com', kind: 'screenshot', status: 'queued', authorName: 'Author', startedAt: envelope.occurredAt },
    })
    expect(change).toMatchObject({ type: 'create', record: { id: 'record', status: 'queued', finishedAt: null } })
  })

  it('finishes the copy with the status of the event', () => {
    const data = { ...owner, finishedAt: envelope.occurredAt }
    expect(changeFrom({ ...envelope, type: 'CaptureFailed', data })).toMatchObject({ status: 'failed' })
    expect(changeFrom({ ...envelope, type: 'CaptureCancelled', data })).toMatchObject({ status: 'cancelled' })
  })

  it('ignores internal capture events', () => {
    const event: RecordEvent = { ...envelope, type: 'CaptureErrored', data: { ...owner, reason: 'timeout' } }
    expect(changeFrom(event)).toBeNull()
  })
})

describe('fileCounts', () => {
  it('counts the file of the kind only after completion', () => {
    expect(fileCounts({ kind: 'screenshot', status: 'completed' })).toEqual({ imageCount: 1, videoCount: 0 })
    expect(fileCounts({ kind: 'navigation_video', status: 'completed' })).toEqual({ imageCount: 0, videoCount: 1 })
    expect(fileCounts({ kind: 'screenshot', status: 'failed' })).toEqual({ imageCount: 0, videoCount: 0 })
  })
})
