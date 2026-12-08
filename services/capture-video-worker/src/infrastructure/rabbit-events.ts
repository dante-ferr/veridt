import { randomUUID } from 'node:crypto'
import amqp, { type ConfirmChannel } from 'amqplib'
import { auditEventRecorded, captureErrored, captureExecuted, type RecordEvent } from '@veridt/events'
import type {
  AuditPublisher,
  CaptureExecutedPayload,
  CaptureExecutedPublisher,
  FailurePublisher,
  SessionOwner,
} from '../application/ports'

const exchange = 'veridt.events'

export class RabbitEvents implements AuditPublisher, FailurePublisher, CaptureExecutedPublisher {
  private channel: Promise<ConfirmChannel> | null = null

  constructor(private readonly url: string) {}

  async publish(owner: SessionOwner, action: string, detail: Record<string, string>): Promise<void> {
    const event = auditEventRecorded.parse({
      type: 'AuditEventRecorded',
      version: 1,
      id: randomUUID(),
      occurredAt: new Date().toISOString(),
      data: {
        actorId: owner.accountId,
        organizationId: owner.organizationId,
        recordId: owner.recordId,
        action,
        traceId: owner.recordId,
        detail,
      },
    })
    await this.send(event)
  }

  async executed(payload: CaptureExecutedPayload): Promise<void> {
    const event = captureExecuted.parse({
      type: 'CaptureExecuted',
      version: 1,
      id: randomUUID(),
      occurredAt: payload.finishedAt.toISOString(),
      data: {
        recordId: payload.owner.recordId,
        authorId: payload.owner.accountId,
        organizationId: payload.owner.organizationId,
        startedAt: payload.startedAt.toISOString(),
        finishedAt: payload.finishedAt.toISOString(),
        artifacts: payload.artifacts,
        technicalMetadata: payload.technicalMetadata,
      },
    })
    await this.send(event)
  }

  async errored(owner: SessionOwner, reason: string): Promise<void> {
    await this.send(
      captureErrored.parse({
        type: 'CaptureErrored',
        version: 1,
        id: randomUUID(),
        occurredAt: new Date().toISOString(),
        data: { recordId: owner.recordId, authorId: owner.accountId, organizationId: owner.organizationId, reason },
      }),
    )
  }

  private async send(event: RecordEvent): Promise<void> {
    const channel = await this.connect()
    channel.publish(exchange, event.type, Buffer.from(JSON.stringify(event)), {
      persistent: true,
      contentType: 'application/json',
      messageId: event.id,
      type: event.type,
    })
    await channel.waitForConfirms()
  }

  async flush(): Promise<void> {
    await (await this.channel)?.waitForConfirms()
  }

  private connect(): Promise<ConfirmChannel> {
    this.channel ??= (async () => {
      const connection = await amqp.connect(this.url)
      connection.on('close', () => (this.channel = null))
      const channel = await connection.createConfirmChannel()
      await channel.assertExchange(exchange, 'topic', { durable: true })
      return channel
    })().catch((error: unknown) => {
      this.channel = null
      throw error
    })
    return this.channel
  }
}
