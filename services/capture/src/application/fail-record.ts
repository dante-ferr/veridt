import { finishRecord } from './finish-record'
import type { CaptureStore } from './ports'

export class FailRecord {
  constructor(private readonly store: CaptureStore) {}

  // 'missing': the record may not have been written yet.
  async execute(id: string): Promise<'done' | 'missing'> {
    const record = await this.store.find(id)
    if (!record) return 'missing'
    await finishRecord(this.store, record, 'failed')
    return 'done'
  }

  // Videos whose worker never reported back (ADR-005).
  async expire(startedBefore: Date): Promise<number> {
    const stale = await this.store.videosStartedBefore(startedBefore)
    for (const record of stale) await finishRecord(this.store, record, 'failed')
    return stale.length
  }
}
