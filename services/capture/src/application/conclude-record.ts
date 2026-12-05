import { finishRecord, type FinishResult } from './finish-record'
import { ownedRecord } from './owned-record'
import type { CaptureStore, VideoBrowsers } from './ports'
import type { RequestContext } from './request-context'

export class ConcludeRecord {
  constructor(
    private readonly store: CaptureStore,
    private readonly browsers: VideoBrowsers,
  ) {}

  async execute(context: RequestContext, id: string): Promise<FinishResult | 'not_found'> {
    const record = await ownedRecord(this.store, context, id)
    if (!record) return 'not_found'
    const result = await finishRecord(this.store, record, 'completed')
    // A browser left open expires on its own.
    if (result === 'finished') await this.browsers.close(id, 'concluded').catch(() => undefined)
    return result
  }
}
