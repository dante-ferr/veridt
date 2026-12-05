import { Injectable, type OnModuleDestroy } from '@nestjs/common'
import type { ChannelModel } from 'amqplib'
import amqp from 'amqplib'
import { VideoBrowsers, type VideoRequest } from '../application/ports'
import { Config } from './config'

const allocationQueue = 'capture.video.allocate'
const controlExchange = 'veridt.video'
// A request nobody takes in this time is dropped by the broker.
const waitForWorkerMs = 8000
const waitForReplyMs = 30_000

// The worker accepts no calls besides the video itself (ADR-001), so it is reached through the broker.
@Injectable()
export class RabbitVideoBrowsers extends VideoBrowsers implements OnModuleDestroy {
  private connection: Promise<ChannelModel> | null = null

  constructor(private readonly config: Config) {
    super()
  }

  async allocate(request: VideoRequest): Promise<'opened' | 'unavailable'> {
    try {
      const channel = await (await this.connect()).createConfirmChannel()
      try {
        await channel.assertQueue(allocationQueue, { durable: false })
        const reply = new Promise<string>((resolve) => {
          // The worker answers twice: when it takes the request and when the page is open.
          let timeout = setTimeout(() => resolve('timeout'), waitForWorkerMs + 500)
          void channel.consume(
            'amq.rabbitmq.reply-to',
            (message) => {
              clearTimeout(timeout)
              const answer = message?.content.toString() ?? 'failed'
              if (answer === 'accepted') timeout = setTimeout(() => resolve('timeout'), waitForReplyMs)
              else resolve(answer)
            },
            { noAck: true },
          )
        })
        channel.sendToQueue(allocationQueue, Buffer.from(JSON.stringify(request)), {
          replyTo: 'amq.rabbitmq.reply-to',
          expiration: String(waitForWorkerMs),
        })
        const answer = await reply
        if (answer === 'opened') return 'opened'
        // The worker may still be opening it.
        if (answer === 'timeout') await this.close(request.recordId, 'cancelled')
        return 'unavailable'
      } finally {
        await channel.close().catch(() => undefined)
      }
    } catch (error) {
      console.log(JSON.stringify({ msg: 'allocation_failed', type: error instanceof Error ? error.name : 'error' }))
      return 'unavailable'
    }
  }

  async close(recordId: string, reason: 'concluded' | 'cancelled'): Promise<void> {
    const channel = await (await this.connect()).createConfirmChannel()
    try {
      await channel.assertExchange(controlExchange, 'direct', { durable: true })
      channel.publish(controlExchange, recordId, Buffer.from(reason))
      await channel.waitForConfirms()
    } finally {
      await channel.close().catch(() => undefined)
    }
  }

  async onModuleDestroy(): Promise<void> {
    await (await this.connection?.catch(() => null))?.close().catch(() => undefined)
  }

  private connect(): Promise<ChannelModel> {
    this.connection ??= amqp
      .connect(this.config.rabbitUrl)
      .then((connection) => {
        connection.on('close', () => (this.connection = null))
        connection.on('error', () => (this.connection = null))
        return connection
      })
      .catch((error: unknown) => {
        this.connection = null
        throw error
      })
    return this.connection
  }
}
