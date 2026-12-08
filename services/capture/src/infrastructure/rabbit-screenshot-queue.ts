import { Injectable, type OnModuleDestroy } from '@nestjs/common'
import type { ChannelModel } from 'amqplib'
import amqp from 'amqplib'
import { ScreenshotQueue, type ScreenshotJob } from '../application/screenshot-queue'
import { Config } from './config'

const jobsQueue = 'capture.screenshot.jobs'
const jobsDeadLetter = 'capture.screenshot.jobs.dlq'

@Injectable()
export class RabbitScreenshotQueue extends ScreenshotQueue implements OnModuleDestroy {
  private connection: Promise<ChannelModel> | null = null

  constructor(private readonly config: Config) {
    super()
  }

  async enqueue(job: ScreenshotJob): Promise<void> {
    const channel = await (await this.connect()).createConfirmChannel()
    try {
      await channel.assertQueue(jobsDeadLetter, { durable: true })
      await channel.assertQueue(jobsQueue, {
        durable: true,
        deadLetterExchange: '',
        deadLetterRoutingKey: jobsDeadLetter,
      })
      channel.sendToQueue(jobsQueue, Buffer.from(JSON.stringify(job)), {
        persistent: true,
        contentType: 'application/json',
        messageId: job.recordId,
      })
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
