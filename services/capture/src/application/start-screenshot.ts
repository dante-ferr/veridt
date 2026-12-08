import { randomUUID } from 'node:crypto'
import { initialStatus, type CaptureRecord } from '../domain/record'
import { recordCreatedEvent } from '../domain/record-events'
import type { CreditReservationPort, ReservationOutcome } from './credit-reservation'
import { finishRecord } from './finish-record'
import type { AddressPolicy, CaptureStore } from './ports'
import type { RequestContext } from './request-context'
import type { ScreenshotQueue } from './screenshot-queue'

export type StartScreenshotResult =
  | { record: CaptureRecord }
  | { refused: 'forbidden' | 'blocked_address' | Exclude<ReservationOutcome, 'reserved'> }

export class StartScreenshot {
  constructor(
    private readonly store: CaptureStore,
    private readonly queue: ScreenshotQueue,
    private readonly credits: CreditReservationPort,
    private readonly addresses: AddressPolicy,
  ) {}

  async execute(input: {
    context: RequestContext
    accessToken: string
    title: string
    url: string
  }): Promise<StartScreenshotResult> {
    const { context, accessToken, title, url } = input
    if (context.role === 'consultant') return { refused: 'forbidden' }
    if (!(await this.addresses.isPublic(url))) return { refused: 'blocked_address' }

    const record: CaptureRecord = {
      id: randomUUID(),
      title,
      url,
      kind: 'screenshot',
      status: initialStatus('screenshot'),
      authorId: context.accountId,
      organizationId: context.organizationId,
      startedAt: new Date(),
      finishedAt: null,
    }

    const outcome = await this.credits.reserve({
      recordId: record.id,
      kind: record.kind,
      accessToken,
      organizationId: record.organizationId,
    })
    if (outcome !== 'reserved') return { refused: outcome }

    await this.store.create(record, recordCreatedEvent(record))

    try {
      await this.queue.enqueue({
        recordId: record.id,
        authorId: record.authorId,
        organizationId: record.organizationId,
        title: record.title,
        url: record.url,
      })
    } catch {
      // Refund the reserved credit when dispatch to the worker queue fails.
      await finishRecord(this.store, record, 'failed').catch(() => undefined)
      return { refused: 'unavailable' }
    }

    return { record }
  }
}
