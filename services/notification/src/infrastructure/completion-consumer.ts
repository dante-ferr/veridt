import { Injectable, type OnModuleDestroy, type OnModuleInit } from '@nestjs/common'
import type { Channel, ChannelModel, ConsumeMessage } from 'amqplib'
import amqp from 'amqplib'
import { captureCompleted } from '@veridt/events'
import { SendCompletionEmail } from '../application/send-completion-email'
import { Config } from './config'
import { PrismaService } from './prisma.service'

const exchange = 'veridt.events'
const queue = 'notification.capture'
const deadLetter = 'notification.capture.dlq'
// About 13 minutes of retries before the dead letter queue.
const maxAttempts = 11

@Injectable()
export class CompletionConsumer implements OnModuleInit, OnModuleDestroy {
  private connection: ChannelModel | null = null
  private stopped = false
  consuming = false

  constructor(
    private readonly sendEmail: SendCompletionEmail,
    private readonly prisma: PrismaService,
    private readonly config: Config,
  ) {}

  onModuleInit(): void {
    this.loop().catch((error: unknown) => log('consumer_stopped', { type: errorName(error) }))
  }

  async onModuleDestroy(): Promise<void> {
    this.stopped = true
    await this.connection?.close().catch(() => undefined)
  }

  private async loop(): Promise<void> {
    while (!this.stopped) {
      try {
        await this.consume()
      } catch (error) {
        log('consumer_retry', { type: errorName(error) })
      }
      if (!this.stopped) await delay(1000)
    }
  }

  private async consume(): Promise<void> {
    const connection = await amqp.connect(this.config.rabbitUrl)
    this.connection = connection
    const closed = new Promise<void>((resolve) => {
      connection.on('close', () => resolve())
      connection.on('error', () => resolve())
    })
    const channel = await connection.createChannel()
    await channel.assertExchange(exchange, 'topic', { durable: true })
    await channel.assertQueue(deadLetter, { durable: true })
    await channel.assertQueue(queue, { durable: true, deadLetterExchange: '', deadLetterRoutingKey: deadLetter })
    await channel.bindQueue(queue, exchange, 'CaptureCompleted')
    await channel.prefetch(5)
    await channel.consume(queue, (message) => {
      if (!message) return
      this.handle(channel, message).catch((error: unknown) => log('delivery_failed', { type: errorName(error) }))
    })
    this.consuming = true
    await closed
    this.consuming = false
  }

  private async handle(channel: Channel, message: ConsumeMessage): Promise<void> {
    const event = captureCompleted.safeParse(readJson(message.content))
    if (!event.success) {
      log('event_dropped')
      channel.ack(message)
      return
    }
    const { id, type } = event.data
    try {
      if (!(await this.prisma.processedEvent.findUnique({ where: { id } }))) {
        const result = await this.sendEmail.execute(event.data)
        await this.prisma.processedEvent.create({ data: { id, type, processedAt: new Date() } })
        log('completion_email', { id, result })
      }
      channel.ack(message)
    } catch (error) {
      const attempts = Number(message.properties.headers?.['x-attempts'] ?? 0)
      log('completion_email_failed', { id, type: errorName(error), attempt: String(attempts + 1) })
      if (attempts + 1 >= maxAttempts) {
        channel.nack(message, false, false)
        return
      }
      // Still unacknowledged while waiting, so a restart redelivers it.
      await delay(Math.min(1000 * 2 ** attempts, 300_000) * (0.5 + Math.random()))
      channel.sendToQueue(queue, message.content, { persistent: true, headers: { 'x-attempts': attempts + 1 } })
      channel.ack(message)
    }
  }
}

function readJson(content: Buffer): unknown {
  try {
    return JSON.parse(content.toString('utf8'))
  } catch {
    return null
  }
}

function log(msg: string, detail: Record<string, string> = {}): void {
  console.log(JSON.stringify({ msg, ...detail }))
}

function errorName(error: unknown): string {
  return error instanceof Error ? error.name : 'error'
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}
