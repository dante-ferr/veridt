import { recordEvent, type RecordEvent } from '@veridt/events'
import { describe, expect, it } from 'vitest'
import type { CaptureRecord } from '../domain/record'
import { CancelRecord } from './cancel-record'
import { ConcludeRecord } from './conclude-record'
import type { ReservationOutcome } from './credit-reservation'
import type { CaptureStore, VideoBrowsers } from './ports'
import { StartVideo } from './start-video'

const context = { accountId: 'account', organizationId: null, role: null }
const input = { context, accessToken: 'token', title: 'T', url: 'https://example.com/' }

function setup(outcome: ReservationOutcome = 'reserved') {
  const records = new Map<string, CaptureRecord>()
  const events: RecordEvent[] = []
  const closed: string[] = []
  const store: CaptureStore = {
    create: async (record, event) => void (records.set(record.id, record), events.push(event)),
    find: async (id) => records.get(id) ?? null,
    beginScreenshot: async () => false,
    finish: async (id, status, finishedAt, event) => {
      records.set(id, { ...records.get(id)!, status, finishedAt })
      events.push(event)
      return true
    },
    staleBefore: async () => [],
    videosStartedBefore: async () => [],
  }
  const browsers: VideoBrowsers = {
    allocate: async () => 'opened',
    close: async (_id, reason) => void closed.push(reason),
  }
  const start = new StartVideo(store, browsers, { reserve: async () => outcome }, { isPublic: async () => true })
  return {
    start,
    conclude: new ConcludeRecord(store, browsers),
    cancel: new CancelRecord(store, browsers),
    records,
    events,
    closed,
  }
}

describe('video lifecycle', () => {
  it('starts and cancels once, publishing valid events', async () => {
    const { start, cancel, events, closed } = setup()
    const result = await start.execute(input)
    if (!('record' in result)) throw new Error(result.refused)
    expect(await cancel.execute(context, result.record.id)).toBe('finished')
    expect(await cancel.execute(context, result.record.id)).toBe('not_in_progress')
    expect(events.map((event) => recordEvent.parse(event).type)).toEqual(['RecordCreated', 'CaptureCancelled'])
    expect(closed).toEqual(['cancelled'])
  })

  it('signals the worker on conclude without completing before CaptureExecuted arrives', async () => {
    const { start, conclude, records, events, closed } = setup()
    const result = await start.execute(input)
    if (!('record' in result)) throw new Error(result.refused)

    expect(await conclude.execute(context, result.record.id)).toBe('finished')
    expect(closed).toEqual(['concluded'])
    expect(records.get(result.record.id)?.status).toBe('in_progress')
    expect(events.map((event) => recordEvent.parse(event).type)).toEqual(['RecordCreated'])
  })

  it('forbids consultant from starting or concluding organizational video captures', async () => {
    const { start, conclude } = setup()
    const consultant = { accountId: 'cons-1', organizationId: 'org-1', role: 'consultant' as const }
    const admin = { accountId: 'admin-1', organizationId: 'org-1', role: 'admin' as const }

    expect(await start.execute({ ...input, context: consultant })).toEqual({ refused: 'forbidden' })

    const started = await start.execute({ ...input, context: admin })
    if (!('record' in started)) throw new Error(started.refused)
    expect(await conclude.execute(consultant, started.record.id)).toBe('forbidden')
  })

  it('hides the record from another account', async () => {
    const { start, cancel } = setup()
    const result = await start.execute(input)
    if (!('record' in result)) throw new Error(result.refused)
    expect(await cancel.execute({ ...context, accountId: 'other' }, result.record.id)).toBe('not_found')
  })

  it('closes the browser and writes nothing without credit', async () => {
    const { start, records, closed } = setup('insufficient_balance')
    expect(await start.execute(input)).toEqual({ refused: 'insufficient_balance' })
    expect(records.size).toBe(0)
    expect(closed).toEqual(['cancelled'])
  })
})
