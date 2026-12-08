import { Injectable } from '@nestjs/common'
import { captureCancelled, captureCompleted, captureFailed } from '@veridt/events'
import { z } from 'zod'
import { ConsumeReservation } from './consume-reservation'
import { RefundReservation } from './refund-reservation'

const captureEvent = z.discriminatedUnion('type', [captureCompleted, captureFailed, captureCancelled])

type CaptureEventType = z.infer<typeof captureEvent>['type']
type Handler = (event: { recordId: string }) => Promise<unknown>

export type DispatchOutcome = { outcome: 'invalid' } | { outcome: 'handled'; type: CaptureEventType; id: string }

@Injectable()
export class DispatchCaptureEvent {
  private readonly handlers: Record<CaptureEventType, Handler>

  constructor(consume: ConsumeReservation, refund: RefundReservation) {
    this.handlers = {
      CaptureCompleted: (event) => consume.execute(event),
      CaptureFailed: (event) => refund.execute(event),
      CaptureCancelled: (event) => refund.execute(event),
    }
  }

  get types(): CaptureEventType[] {
    return Object.keys(this.handlers) as CaptureEventType[]
  }

  async execute(input: { payload: unknown }): Promise<DispatchOutcome> {
    const parsed = captureEvent.safeParse(input.payload)
    if (!parsed.success) return { outcome: 'invalid' }
    const event = parsed.data
    await this.handlers[event.type]({ recordId: event.data.recordId })
    return { outcome: 'handled', type: event.type, id: event.id }
  }
}
