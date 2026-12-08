import { finishRecord, type FinishResult } from './finish-record'
import { ownedRecord } from './owned-record'
import type { CaptureStore, VideoBrowsers } from './ports'
import type { RequestContext } from './request-context'

export type CancelResult = FinishResult | 'not_found' | 'forbidden'

export class CancelRecord {
  constructor(
    private readonly store: CaptureStore,
    private readonly browsers: VideoBrowsers,
  ) {}

  async execute(context: RequestContext, id: string): Promise<CancelResult> {
    if (context.role === 'consultant') return 'forbidden'
    const record = await ownedRecord(this.store, context, id)
    if (!record) return 'not_found'
    const result = await finishRecord(this.store, record, 'cancelled')
    // A browser left open expires on its own.
    if (result === 'finished' && record.kind === 'navigation_video') {
      await this.browsers.close(id, 'cancelled').catch(() => undefined)
    }
    return result
  }
}
