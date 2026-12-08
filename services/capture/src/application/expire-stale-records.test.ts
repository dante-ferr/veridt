import { recordEvent, type RecordEvent } from '@veridt/events'
import { describe, expect, it } from 'vitest'
import type { CaptureRecord } from '../domain/record'
import { ExpireStaleRecords } from './expire-stale-records'
import type { CaptureStore } from './ports'

describe('ExpireStaleRecords', () => {
  it('expires stuck queued and in_progress records and emits CaptureFailed once per record', async () => {
    const now = new Date('2026-12-08T19:00:00.000Z')
    const records = new Map<string, CaptureRecord>([
      [
        '4f0b1a0e-6d2c-4a1e-9b55-0c2a6d9e1f01',
        {
          id: '4f0b1a0e-6d2c-4a1e-9b55-0c2a6d9e1f01',
          title: 'Stuck queued',
          url: 'https://example.com/',
          kind: 'screenshot',
          status: 'queued',
          authorId: 'user-1',
          organizationId: null,
          startedAt: new Date('2026-12-08T18:50:00.000Z'),
          finishedAt: null,
        },
      ],
      [
        '4f0b1a0e-6d2c-4a1e-9b55-0c2a6d9e1f02',
        {
          id: '4f0b1a0e-6d2c-4a1e-9b55-0c2a6d9e1f02',
          title: 'Stuck in_progress screenshot',
          url: 'https://example.com/',
          kind: 'screenshot',
          status: 'in_progress',
          authorId: 'user-2',
          organizationId: 'org-1',
          startedAt: new Date('2026-12-08T18:45:00.000Z'),
          finishedAt: null,
        },
      ],
      [
        '4f0b1a0e-6d2c-4a1e-9b55-0c2a6d9e1f03',
        {
          id: '4f0b1a0e-6d2c-4a1e-9b55-0c2a6d9e1f03',
          title: 'Fresh screenshot',
          url: 'https://example.com/',
          kind: 'screenshot',
          status: 'queued',
          authorId: 'user-3',
          organizationId: null,
          startedAt: new Date('2026-12-08T18:58:00.000Z'),
          finishedAt: null,
        },
      ],
    ])
    const events: RecordEvent[] = []

    const store: CaptureStore = {
      create: async () => undefined,
      find: async (id) => records.get(id) ?? null,
      beginScreenshot: async () => false,
      finish: async (id, status, finishedAt, event) => {
        const current = records.get(id)
        if (!current || (current.status !== 'queued' && current.status !== 'in_progress')) return false
        records.set(id, { ...current, status, finishedAt })
        events.push(event)
        return true
      },
      staleBefore: async ({ queuedBefore, screenshotInProgressBefore, videoInProgressBefore }) =>
        Array.from(records.values()).filter((r) => {
          if (r.kind === 'screenshot' && r.status === 'queued') return r.startedAt < queuedBefore
          if (r.kind === 'screenshot' && r.status === 'in_progress') return r.startedAt < screenshotInProgressBefore
          if (r.kind === 'navigation_video' && r.status === 'in_progress') return r.startedAt < videoInProgressBefore
          return false
        }),
      videosStartedBefore: async () => [],
    }

    const expirer = new ExpireStaleRecords(
      store,
      { queuedMs: 5 * 60_000, screenshotInProgressMs: 10 * 60_000, videoInProgressMs: 60 * 60_000 },
      () => now,
    )

    expect(await expirer.execute()).toBe(2)
    expect(await expirer.execute()).toBe(0)
    expect(events.map((e) => recordEvent.parse(e).type)).toEqual(['CaptureFailed', 'CaptureFailed'])
    expect(records.get('4f0b1a0e-6d2c-4a1e-9b55-0c2a6d9e1f03')?.status).toBe('queued')
  })
})
