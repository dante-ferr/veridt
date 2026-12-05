import { finishRecord, type FinishResult } from './finish-record'
import { ownedRecord } from './owned-record'
import type { CaptureStore, VideoBrowsers } from './ports'
import type { RequestContext } from './request-context'

export class CancelRecord {
  constructor(
    private readonly store: CaptureStore,
    private readonly browsers: VideoBrowsers,
  ) {}

  async execute(context: RequestContext, id: string): Promise<FinishResult | 'not_found'> {
    const record = await ownedRecord(this.store, context, id)
    if (!record) return 'not_found'
    const result = await finishRecord(this.store, record, 'cancelled')
    // A browser left open expires on its own.
    if (result === 'finished') await this.browsers.close(id, 'cancelled').catch(() => undefined)
    return result
  }
}
