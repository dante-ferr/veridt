import { recordEvent, type RecordEvent } from '@veridt/events'
import { describe, expect, it } from 'vitest'
import type { CaptureRecord } from '../domain/record'
import { CancelRecord } from './cancel-record'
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
  return { start, cancel: new CancelRecord(store, browsers), records, events, closed }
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
