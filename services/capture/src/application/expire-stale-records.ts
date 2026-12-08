import { finishRecord } from './finish-record'
import type { CaptureStore } from './ports'

export type StaleTtls = {
  queuedMs: number
  screenshotInProgressMs: number
  videoInProgressMs: number
}

export class ExpireStaleRecords {
  constructor(
    private readonly store: CaptureStore,
    private readonly ttls: StaleTtls,
    private readonly clock: () => Date = () => new Date(),
  ) {}

  async execute(): Promise<number> {
    const now = this.clock()
    const stale = await this.store.staleBefore({
      queuedBefore: new Date(now.getTime() - this.ttls.queuedMs),
      screenshotInProgressBefore: new Date(now.getTime() - this.ttls.screenshotInProgressMs),
      videoInProgressBefore: new Date(now.getTime() - this.ttls.videoInProgressMs),
    })

    let expired = 0
    for (const record of stale) {
      const result = await finishRecord(this.store, record, 'failed', undefined, now)
      if (result === 'finished') expired += 1
    }
    return expired
  }
}
