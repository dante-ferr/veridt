import { randomUUID } from 'node:crypto'
import { initialStatus, type CaptureRecord } from '../domain/record'
import { recordCreatedEvent } from '../domain/record-events'
import type { CreditReservationPort, ReservationOutcome } from './credit-reservation'
import type { AddressPolicy, CaptureStore, VideoBrowsers } from './ports'
import type { RequestContext } from './request-context'

export type StartResult =
  | { record: CaptureRecord }
  | { refused: 'forbidden' | 'blocked_address' | 'no_browser' | Exclude<ReservationOutcome, 'reserved'> }

export class StartVideo {
  constructor(
    private readonly store: CaptureStore,
    private readonly browsers: VideoBrowsers,
    private readonly credits: CreditReservationPort,
    private readonly addresses: AddressPolicy,
  ) {}

  async execute(input: {
    context: RequestContext
    accessToken: string
    title: string
    url: string
  }): Promise<StartResult> {
    const { context, accessToken, title, url } = input
    if (context.role === 'consultant') return { refused: 'forbidden' }
    if (!(await this.addresses.isPublic(url))) return { refused: 'blocked_address' }

    const record: CaptureRecord = {
      id: randomUUID(),
      title,
      url,
      kind: 'navigation_video',
      status: initialStatus('navigation_video'),
      authorId: context.accountId,
      organizationId: context.organizationId,
      startedAt: new Date(),
      finishedAt: null,
    }
    // The browser comes first, so no credit is reserved when none is free.
    const allocated = await this.browsers.allocate({
      recordId: record.id,
      accountId: record.authorId,
      organizationId: record.organizationId,
      url,
      title,
    })
    if (allocated !== 'opened') return { refused: 'no_browser' }

    try {
      const outcome = await this.credits.reserve({
        recordId: record.id,
        kind: record.kind,
        accessToken,
        organizationId: record.organizationId,
      })
      if (outcome !== 'reserved') {
        await this.browsers.close(record.id, 'cancelled')
        return { refused: outcome }
      }
      await this.store.create(record, recordCreatedEvent(record))
    } catch (error) {
      await this.browsers.close(record.id, 'cancelled')
      throw error
    }
    return { record }
  }
}
