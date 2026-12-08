import { Injectable, type OnModuleDestroy, type OnModuleInit } from '@nestjs/common'
import type { Channel, ChannelModel, ConsumeMessage } from 'amqplib'
import amqp from 'amqplib'
import { captureExecuted } from '@veridt/events'
import { BeginScreenshot } from '../application/begin-screenshot'
import { CompleteScreenshot } from '../application/complete-screenshot'
import { Config } from './config'

const exchange = 'veridt.events'
const beginQueue = 'capture.screenshot.begin'
const executedQueue = 'capture.executed'
const executedDeadLetter = 'capture.executed.dlq'
const maxAttempts = 5

@Injectable()
export class ScreenshotWorkerConsumer implements OnModuleInit, OnModuleDestroy {
  private connection: ChannelModel | null = null
  private stopped = false
  consuming = false

  constructor(
    private readonly beginScreenshot: BeginScreenshot,
    private readonly completeScreenshot: CompleteScreenshot,
    private readonly config: Config,
  ) {}

  onModuleInit(): void {
    this.loop().catch((error: unknown) => log('screenshot_consumer_stopped', { type: errorName(error) }))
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
        log('screenshot_consumer_retry', { type: errorName(error) })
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
    await channel.assertQueue(beginQueue, { durable: false })
    await channel.assertQueue(executedDeadLetter, { durable: true })
    await channel.assertQueue(executedQueue, {
      durable: true,
      deadLetterExchange: '',
      deadLetterRoutingKey: executedDeadLetter,
    })
    await channel.bindQueue(executedQueue, exchange, 'CaptureExecuted')
    await channel.prefetch(1)

    await channel.consume(beginQueue, (message) => {
      if (!message) return
      this.handleBegin(channel, message).catch((error: unknown) => log('begin_failed', { type: errorName(error) }))
    })
    await channel.consume(executedQueue, (message) => {
      if (!message) return
      this.handleExecuted(channel, message).catch((error: unknown) => log('executed_delivery_failed', { type: errorName(error) }))
    })

    this.consuming = true
    await closed
    this.consuming = false
  }

  private async handleBegin(channel: Channel, message: ConsumeMessage): Promise<void> {
    const payload = readJson(message.content) as { recordId?: unknown } | null
    const recordId = typeof payload?.recordId === 'string' ? payload.recordId : ''
    const authorized = recordId ? await this.beginScreenshot.execute(recordId).catch(() => false) : false
    if (message.properties.replyTo) {
      channel.sendToQueue(message.properties.replyTo, Buffer.from(JSON.stringify({ authorized })), {
        correlationId: message.properties.correlationId,
        contentType: 'application/json',
      })
    }
    channel.ack(message)
  }

  private async handleExecuted(channel: Channel, message: ConsumeMessage): Promise<void> {
    const event = captureExecuted.safeParse(readJson(message.content))
    if (!event.success) {
      log('executed_event_dropped')
      channel.ack(message)
      return
    }
    const { id, data } = event.data
    const outcome = await this.completeScreenshot.execute(event.data).catch((error: unknown) => {
      log('complete_screenshot_error', { id, recordId: data.recordId, type: errorName(error) })
      return 'retry' as const
    })

    if (outcome === 'completed' || outcome === 'failed' || outcome === 'ignored') {
      channel.ack(message)
      log('screenshot_processed', { id, recordId: data.recordId, outcome })
      return
    }

    const attempts = Number(message.properties.headers?.['x-attempts'] ?? 0)
    if (attempts + 1 >= maxAttempts) {
      channel.nack(message, false, false)
      return
    }
    await delay(backoff(attempts))
    channel.sendToQueue(executedQueue, message.content, { persistent: true, headers: { 'x-attempts': attempts + 1 } })
    channel.ack(message)
  }
}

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
