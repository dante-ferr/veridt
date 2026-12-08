import { Injectable, type OnModuleDestroy, type OnModuleInit } from '@nestjs/common'
import type { Channel, ChannelModel, ConsumeMessage } from 'amqplib'
import amqp from 'amqplib'
import { recordEvent } from '@veridt/events'
import { RecordStore } from '../application/record-store'
import { auditFrom } from '../domain/audit-entry'
import { changeFrom } from '../domain/record-change'
import { Config } from './config'

const exchange = 'veridt.events'
const queue = 'records.views'
const deadLetter = 'records.views.dlq'
const types = ['RecordCreated', 'CaptureCompleted', 'CaptureFailed', 'CaptureCancelled', 'AuditEventRecorded']
const maxAttempts = 5

@Injectable()
export class RecordEventConsumer implements OnModuleInit, OnModuleDestroy {
  private connection: ChannelModel | null = null
  private stopped = false
  consuming = false

  constructor(
    private readonly store: RecordStore,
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

  // Resolves when the connection closes.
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
    for (const type of types) await channel.bindQueue(queue, exchange, type)
    // One at a time keeps the publishing order.
    await channel.prefetch(1)
    await channel.consume(queue, (message) => {
      if (!message) return
      this.handle(channel, message).catch((error: unknown) => log('delivery_failed', { type: errorName(error) }))
    })
    this.consuming = true
    await closed
    this.consuming = false
  }

  private async handle(channel: Channel, message: ConsumeMessage): Promise<void> {
    const event = recordEvent.safeParse(readJson(message.content))
    const audit = event.success ? auditFrom(event.data) : null
    if (!event.success || !audit) {
      log('event_dropped')
      channel.ack(message)
      return
    }
    const { id, type } = event.data
    const change = changeFrom(event.data)
    // The trail is written first: it does not depend on the read copy.
    const write = async () => {
      await this.store.appendAudit(audit)
      return change ? this.store.apply(id, change) : ('applied' as const)
    }
    const result = await write().catch((error: unknown) => {
      log('event_failed', { id, type: errorName(error) })
      return 'failed' as const
    })
    if (result === 'applied' || result === 'duplicate') {
      channel.ack(message)
      log('event_applied', { id, type, result })
      return
    }
    // The creation may still be on its way, so try again later.
    const attempts = Number(message.properties.headers?.['x-attempts'] ?? 0)
    if (attempts + 1 >= maxAttempts) {
      channel.nack(message, false, false)
      return
    }
    await delay(backoff(attempts))
    // Straight to this queue, so other consumers of the event do not receive it again.
    channel.sendToQueue(queue, message.content, { persistent: true, headers: { 'x-attempts': attempts + 1 } })
    channel.ack(message)
  }
}

// Exponential with random jitter (ADR-005).
function backoff(attempts: number): number {
  return 1000 * 2 ** attempts * (0.5 + Math.random())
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
