import { Injectable, type OnModuleDestroy, type OnModuleInit } from '@nestjs/common'
import { ExpireStaleRecords } from '../application/expire-stale-records'
import { Config } from './config'

@Injectable()
export class StaleRecordExpirer implements OnModuleInit, OnModuleDestroy {
  private timer: NodeJS.Timeout | null = null
  private running = false

  constructor(
    private readonly expirer: ExpireStaleRecords,
    private readonly config: Config,
  ) {}

  onModuleInit(): void {
    this.timer = setInterval(() => {
      this.tick().catch((error: unknown) => {
        console.log(
          JSON.stringify({ msg: 'stale_expiry_failed', type: error instanceof Error ? error.name : 'error' }),
        )
      })
    }, this.config.expiryIntervalMs)
  }

  onModuleDestroy(): void {
    if (this.timer) clearInterval(this.timer)
  }

  private async tick(): Promise<void> {
    if (this.running) return
    this.running = true
    try {
      const count = await this.expirer.execute()
      if (count > 0) {
        console.log(JSON.stringify({ msg: 'stale_records_expired', count }))
      }
    } finally {
      this.running = false
    }
  }
}
