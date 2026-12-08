import type { FinishResult } from './finish-record'
import { ownedRecord } from './owned-record'
import type { CaptureStore, VideoBrowsers } from './ports'
import type { RequestContext } from './request-context'

export type ConcludeResult = FinishResult | 'not_found' | 'forbidden'

export class ConcludeRecord {
  constructor(
    private readonly store: CaptureStore,
    private readonly browsers: VideoBrowsers,
  ) {}

  async execute(context: RequestContext, id: string): Promise<ConcludeResult> {
    if (context.role === 'consultant') return 'forbidden'
    const record = await ownedRecord(this.store, context, id)
    if (!record) return 'not_found'
    if (record.kind !== 'navigation_video' || record.status !== 'in_progress') {
      return 'not_in_progress'
    }
    // Signal the worker to finalize the recording, upload video.webm, and publish CaptureExecuted.
    await this.browsers.close(id, 'concluded')
    return 'finished'
  }
}
