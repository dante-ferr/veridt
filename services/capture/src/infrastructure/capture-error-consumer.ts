import { Injectable, type OnModuleDestroy, type OnModuleInit } from '@nestjs/common'
import type { Channel, ChannelModel, ConsumeMessage } from 'amqplib'
import amqp from 'amqplib'
import { captureErrored } from '@veridt/events'
import { FailRecord } from '../application/fail-record'
import { Config } from './config'

const exchange = 'veridt.events'
const queue = 'capture.errored'
const deadLetter = 'capture.errored.dlq'
const maxAttempts = 5
// Longer than the worker's session limit.
const staleAfterMs = 20 * 60_000

@Injectable()
export class CaptureErrorConsumer implements OnModuleInit, OnModuleDestroy {
  private connection: ChannelModel | null = null
  private stopped = false
  consuming = false
  private expiry: NodeJS.Timeout | null = null

  constructor(
    private readonly records: FailRecord,
    private readonly config: Config,
  ) {}

  onModuleInit(): void {
    this.expiry = setInterval(() => {
      this.records
        .expire(new Date(Date.now() - staleAfterMs))
        .catch((error: unknown) => log('expiry_failed', { type: errorName(error) }))
    }, 60_000)
    this.loop().catch((error: unknown) => log('consumer_stopped', { type: errorName(error) }))
  }

  async onModuleDestroy(): Promise<void> {
    this.stopped = true
    if (this.expiry) clearInterval(this.expiry)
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
    await channel.bindQueue(queue, exchange, 'CaptureErrored')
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
    const event = captureErrored.safeParse(readJson(message.content))
    if (!event.success) {
      log('event_dropped')
      channel.ack(message)
      return
    }
    const { id, data } = event.data
    const result = await this.records.execute(data.recordId).catch((error: unknown) => {
      log('event_failed', { id, type: errorName(error) })
      return 'failed' as const
    })
    if (result === 'done') {
      channel.ack(message)
      log('capture_failed', { id, recordId: data.recordId, reason: data.reason })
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
