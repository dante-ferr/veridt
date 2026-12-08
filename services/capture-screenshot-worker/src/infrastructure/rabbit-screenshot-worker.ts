import { randomUUID } from 'node:crypto'
import amqp, { type Channel, type ChannelModel, type ConfirmChannel, type ConsumeMessage } from 'amqplib'
import { captureErrored, captureExecuted, type RecordEvent } from '@veridt/events'
import { z } from 'zod'
import type {
  CaptureCoordinator,
  CaptureEventPublisher,
  CaptureExecutedPayload,
  CaptureOwner,
  ScreenshotJob,
} from '../application/ports'
import type { ProcessScreenshotJob } from '../application/process-screenshot-job'

const eventsExchange = 'veridt.events'
const jobsQueue = 'capture.screenshot.jobs'
const jobsDeadLetter = 'capture.screenshot.jobs.dlq'
const beginQueue = 'capture.screenshot.begin'
const rpcTimeoutMs = 5_000

const jobSchema = z.object({
  recordId: z.string().uuid(),
  authorId: z.string().min(1),
  organizationId: z.string().min(1).nullable(),
  title: z.string().min(1),
  url: z.string().url(),
})

export class RabbitScreenshotWorker implements CaptureCoordinator, CaptureEventPublisher {
  private connection: ChannelModel | null = null
  private publishChannel: ConfirmChannel | null = null
  private stopped = false

  constructor(private readonly rabbitUrl: string) {}

  async run(processor: ProcessScreenshotJob): Promise<void> {
    while (!this.stopped) {
      try {
        await this.consume(processor)
      } catch (error) {
        log('worker_retry', { type: errorName(error) })
      }
      if (!this.stopped) await delay(1000)
    }
  }

  async stop(): Promise<void> {
    this.stopped = true
    await this.publishChannel?.close().catch(() => undefined)
    await this.connection?.close().catch(() => undefined)
  }

  async authorizeStart(recordId: string): Promise<boolean> {
    const connection = this.connection
    if (!connection) return false
    const channel = await connection.createChannel()
    try {
      await channel.assertQueue(beginQueue, { durable: false })
      const correlationId = randomUUID()
      const reply = new Promise<boolean>((resolve) => {
        const timeout = setTimeout(() => resolve(false), rpcTimeoutMs)
        void channel.consume(
          'amq.rabbitmq.reply-to',
          (message) => {
            if (!message || message.properties.correlationId !== correlationId) return
            clearTimeout(timeout)
            const parsed = readJson(message.content) as { authorized?: unknown } | null
            resolve(parsed?.authorized === true)
          },
          { noAck: true },
        )
      })
      channel.sendToQueue(beginQueue, Buffer.from(JSON.stringify({ recordId })), {
        replyTo: 'amq.rabbitmq.reply-to',
        correlationId,
        expiration: String(rpcTimeoutMs),
        contentType: 'application/json',
      })
      return await reply
    } finally {
      await channel.close().catch(() => undefined)
    }
  }

  async publishExecuted(payload: CaptureExecutedPayload): Promise<void> {
    const event = captureExecuted.parse({
      type: 'CaptureExecuted',
      version: 1,
      id: randomUUID(),
      occurredAt: payload.finishedAt.toISOString(),
      data: {
        recordId: payload.owner.recordId,
        authorId: payload.owner.authorId,
        organizationId: payload.owner.organizationId,
        startedAt: payload.startedAt.toISOString(),
        finishedAt: payload.finishedAt.toISOString(),
        artifacts: payload.artifacts,
        technicalMetadata: payload.technicalMetadata,
      },
    })
    await this.publishEvent(event)
  }

  async publishErrored(owner: CaptureOwner, reason: string): Promise<void> {
    const event = captureErrored.parse({
      type: 'CaptureErrored',
      version: 1,
      id: randomUUID(),
      occurredAt: new Date().toISOString(),
      data: {
        recordId: owner.recordId,
        authorId: owner.authorId,
        organizationId: owner.organizationId,
        reason,
      },
    })
    await this.publishEvent(event)
  }

  private async publishEvent(event: RecordEvent): Promise<void> {
    const channel = await this.ensurePublishChannel()
    channel.publish(eventsExchange, event.type, Buffer.from(JSON.stringify(event)), {
      persistent: true,
      contentType: 'application/json',
      messageId: event.id,
      type: event.type,
    })
    await channel.waitForConfirms()
  }

  private async ensurePublishChannel(): Promise<ConfirmChannel> {
    if (this.publishChannel) return this.publishChannel
    if (!this.connection) throw new Error('rabbit_not_connected')
    const channel = await this.connection.createConfirmChannel()
    await channel.assertExchange(eventsExchange, 'topic', { durable: true })
    channel.on('close', () => (this.publishChannel = null))
    this.publishChannel = channel
    return channel
  }

  private async consume(processor: ProcessScreenshotJob): Promise<void> {
    const connection = await amqp.connect(this.rabbitUrl)
    this.connection = connection
    this.publishChannel = null
    const closed = new Promise<void>((resolve) => {
      connection.on('close', () => resolve())
      connection.on('error', () => resolve())
    })
    const channel = await connection.createChannel()
    await channel.assertExchange(eventsExchange, 'topic', { durable: true })
    await channel.assertQueue(jobsDeadLetter, { durable: true })
    await channel.assertQueue(jobsQueue, {
      durable: true,
      deadLetterExchange: '',
      deadLetterRoutingKey: jobsDeadLetter,
    })
    await channel.prefetch(1)

    log('worker_ready', { queue: jobsQueue })
    await channel.consume(jobsQueue, (message) => {
      if (!message) return
      this.handleJob(channel, message, processor).catch((error: unknown) => {
        log('job_unhandled_error', { type: errorName(error) })
        channel.nack(message, false, false)
      })
    })
    await closed
    this.connection = null
    this.publishChannel = null
  }

  private async handleJob(channel: Channel, message: ConsumeMessage, processor: ProcessScreenshotJob): Promise<void> {
    const parsed = jobSchema.safeParse(readJson(message.content))
    if (!parsed.success) {
      log('job_dropped')
      channel.ack(message)
      return
    }
    const job: ScreenshotJob = parsed.data
    const outcome = await processor.execute(job)
    channel.ack(message)
    log('job_finished', { recordId: job.recordId, outcome })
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
