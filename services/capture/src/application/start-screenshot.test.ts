import { recordEvent, type RecordEvent } from '@veridt/events'
import { describe, expect, it } from 'vitest'
import type { CaptureRecord } from '../domain/record'
import { CancelRecord } from './cancel-record'
import type { ReservationOutcome } from './credit-reservation'
import { GetCapture } from './get-capture'
import type { CaptureStore, VideoBrowsers } from './ports'
import type { RequestContext } from './request-context'
import type { ScreenshotJob, ScreenshotQueue } from './screenshot-queue'
import { StartScreenshot } from './start-screenshot'

function setup(options?: {
  reservation?: ReservationOutcome
  isPublic?: boolean
  enqueueError?: boolean
}) {
  const records = new Map<string, CaptureRecord>()
  const events: RecordEvent[] = []
  const jobs: ScreenshotJob[] = []
  let reserveCalls = 0

  const store: CaptureStore = {
    create: async (record, event) => {
      records.set(record.id, record)
      events.push(event)
    },
    find: async (id) => records.get(id) ?? null,
    beginScreenshot: async (id) => {
      const current = records.get(id)
      if (!current || current.kind !== 'screenshot' || current.status !== 'queued') return false
      records.set(id, { ...current, status: 'in_progress' })
      return true
    },
    finish: async (id, status, finishedAt, event) => {
      const current = records.get(id)
      if (!current) return false
      if (status === 'completed' && current.status !== 'in_progress') return false
      if (status !== 'completed' && current.status !== 'queued' && current.status !== 'in_progress') return false
      records.set(id, { ...current, status, finishedAt })
      events.push(event)
      return true
    },
    staleBefore: async () => [],
    videosStartedBefore: async () => [],
  }

  const queue: ScreenshotQueue = {
    enqueue: async (job) => {
      if (options?.enqueueError) throw new Error('broker_down')
      jobs.push(job)
    },
  }

  const browsers: VideoBrowsers = {
    allocate: async () => 'opened',
    close: async () => undefined,
  }

  const start = new StartScreenshot(
    store,
    queue,
    {
      reserve: async () => {
        reserveCalls += 1
        return options?.reservation ?? 'reserved'
      },
    },
    { isPublic: async () => options?.isPublic ?? true },
  )

  return {
    start,
    cancel: new CancelRecord(store, browsers),
    get: new GetCapture(store),
    records,
    events,
    jobs,
    reserveCalls: () => reserveCalls,
  }
}

describe('StartScreenshot, GetCapture and CancelRecord', () => {
  it('starts a personal screenshot in queued status, emits RecordCreated, and enqueues job', async () => {
    const { start, events, jobs } = setup()
    const context: RequestContext = { accountId: 'user-1', organizationId: null, role: null }

    const result = await start.execute({ context, accessToken: 'tok', title: 'Example', url: 'https://example.com/' })
    expect('record' in result).toBe(true)
    if (!('record' in result)) return

    expect(result.record.kind).toBe('screenshot')
    expect(result.record.status).toBe('queued')
    expect(result.record.authorId).toBe('user-1')
    expect(result.record.organizationId).toBeNull()
    expect(events.map((e) => recordEvent.parse(e).type)).toEqual(['RecordCreated'])
    expect(jobs).toHaveLength(1)
    expect(jobs[0]?.recordId).toBe(result.record.id)
  })

  it('allows admin and employee in organization context, but forbids consultant on start and cancel', async () => {
    const { start, cancel, get } = setup()
    const admin: RequestContext = { accountId: 'admin-1', organizationId: 'org-1', role: 'admin' }
    const employee: RequestContext = { accountId: 'emp-1', organizationId: 'org-1', role: 'employee' }
    const consultant: RequestContext = { accountId: 'cons-1', organizationId: 'org-1', role: 'consultant' }

    const consultantStart = await start.execute({
      context: consultant,
      accessToken: 'tok',
      title: 'Blocked',
      url: 'https://example.com/',
    })
    expect(consultantStart).toEqual({ refused: 'forbidden' })

    const adminResult = await start.execute({
      context: admin,
      accessToken: 'tok',
      title: 'Admin capture',
      url: 'https://example.com/',
    })
    expect('record' in adminResult).toBe(true)
    if (!('record' in adminResult)) return

    const empResult = await start.execute({
      context: employee,
      accessToken: 'tok',
      title: 'Employee capture',
      url: 'https://example.com/',
    })
    expect('record' in empResult).toBe(true)

    // Consultant can view organization capture status, but cannot cancel.
    expect(await get.execute(consultant, adminResult.record.id)).not.toBeNull()
    expect(await cancel.execute(consultant, adminResult.record.id)).toBe('forbidden')
    // Author can cancel a queued screenshot.
    expect(await cancel.execute(admin, adminResult.record.id)).toBe('finished')
  })

  it('validates URL before reserving credit', async () => {
    const { start, reserveCalls } = setup({ isPublic: false })
    const context: RequestContext = { accountId: 'user-1', organizationId: null, role: null }

    const result = await start.execute({
      context,
      accessToken: 'tok',
      title: 'Internal',
      url: 'http://127.0.0.1/',
    })
    expect(result).toEqual({ refused: 'blocked_address' })
    expect(reserveCalls()).toBe(0)
  })

  it('refuses with insufficient_balance (409) and unavailable (503) without creating record', async () => {
    const context: RequestContext = { accountId: 'user-1', organizationId: null, role: null }

    const noBalance = setup({ reservation: 'insufficient_balance' })
    expect(
      await noBalance.start.execute({ context, accessToken: 'tok', title: 'T', url: 'https://example.com/' }),
    ).toEqual({ refused: 'insufficient_balance' })
    expect(noBalance.records.size).toBe(0)

    const down = setup({ reservation: 'unavailable' })
    expect(
      await down.start.execute({ context, accessToken: 'tok', title: 'T', url: 'https://example.com/' }),
    ).toEqual({ refused: 'unavailable' })
    expect(down.records.size).toBe(0)
  })

  it('fails the record and emits CaptureFailed if enqueueing fails after credit reservation', async () => {
    const { start, events, records } = setup({ enqueueError: true })
    const context: RequestContext = { accountId: 'user-1', organizationId: null, role: null }

    const result = await start.execute({ context, accessToken: 'tok', title: 'T', url: 'https://example.com/' })
    expect(result).toEqual({ refused: 'unavailable' })
    expect(events.map((e) => recordEvent.parse(e).type)).toEqual(['RecordCreated', 'CaptureFailed'])
    const stored = Array.from(records.values())[0]
    expect(stored?.status).toBe('failed')
  })
})
