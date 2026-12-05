import { randomUUID } from 'node:crypto'
import amqp, { type ConfirmChannel } from 'amqplib'
import { auditEventRecorded } from '@veridt/events'
import type { AuditPublisher, SessionOwner } from '../application/ports'

const exchange = 'veridt.events'

export class RabbitAudit implements AuditPublisher {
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
    const channel = await this.connect()
    channel.publish(exchange, event.type, Buffer.from(JSON.stringify(event)), { persistent: true })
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
