import { Injectable, type OnModuleDestroy } from '@nestjs/common'
import type { Channel, ChannelModel, ConsumeMessage } from 'amqplib'
import amqp from 'amqplib'
import { DispatchCaptureEvent } from '../application/dispatch-capture-event'
import { Config } from './config'

const exchange = 'veridt.events'
const queue = 'payments.capture-events'
const deadLetter = 'payments.capture-events.dlq'
const maxAttempts = 4

@Injectable()
export class CaptureEventConsumer implements OnModuleDestroy {
  private connection: ChannelModel | null = null
  consuming = false
  private stopped = false

  constructor(
    private readonly dispatch: DispatchCaptureEvent,
    private readonly config: Config,
  ) {}

  start(): void {
    this.loop().catch((error: unknown) => {
      console.log(JSON.stringify({ msg: 'consumer_stopped', type: error instanceof Error ? error.name : 'error' }))
    })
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
        console.log(JSON.stringify({ msg: 'consumer_retry', type: error instanceof Error ? error.name : 'error' }))
      }
      if (!this.stopped) await delay(1000)
    }
  }

  private consume(): Promise<void> {
    return new Promise((resolve, reject) => {
      amqp
        .connect(this.config.rabbitUrl)
        .then(async (connection) => {
          this.connection = connection
          const lost = () => {
            this.consuming = false
            resolve()
          }
          connection.on('close', lost)
          connection.on('error', lost)
          const channel = await connection.createChannel()
          await channel.assertExchange(exchange, 'topic', { durable: true })
          await channel.assertQueue(deadLetter, { durable: true })
          await channel.assertQueue(queue, {
            durable: true,
            deadLetterExchange: '',
            deadLetterRoutingKey: deadLetter,
          })
          for (const type of this.dispatch.types) await channel.bindQueue(queue, exchange, type)
          await channel.prefetch(5)
          await channel.consume(queue, (message) => {
            if (!message) return
            this.handle(channel, message).catch((error: unknown) => {
              console.log(JSON.stringify({ msg: 'delivery_failed', type: error instanceof Error ? error.name : 'error' }))
            })
          })
          this.consuming = true
        })
        .catch(reject)
    })
  }

  private async handle(channel: Channel, message: ConsumeMessage): Promise<void> {
    let payload: unknown
    try {
      payload = JSON.parse(message.content.toString('utf8'))
    } catch {
      console.log(JSON.stringify({ msg: 'event_dropped' }))
      channel.ack(message)
      return
    }
    try {
      const result = await this.dispatch.execute({ payload })
      if (result.outcome === 'invalid') {
        console.log(JSON.stringify({ msg: 'event_dropped', id: readId(payload) }))
      } else {
        console.log(JSON.stringify({ msg: 'event_settled', id: result.id, type: result.type }))
      }
      channel.ack(message)
    } catch (error) {
      console.log(JSON.stringify({ msg: 'event_failed', id: readId(payload), type: error instanceof Error ? error.name : 'error' }))
      const attempts = Number(message.properties.headers?.['x-attempts'] ?? 0)
      if (attempts >= maxAttempts) {
        channel.nack(message, false, false)
        return
      }
      await delay(1000 * (attempts + 1))
      // Default exchange straight to this queue: republishing on the topic exchange would also reach other consumers.
      channel.sendToQueue(queue, message.content, {
        persistent: true,
        contentType: 'application/json',
        messageId: message.properties.messageId,
        type: message.properties.type,
        headers: { 'x-attempts': attempts + 1 },
      })
      channel.ack(message)
    }
  }
}

function readId(value: unknown): string | undefined {
  if (typeof value === 'object' && value !== null && 'id' in value && typeof value.id === 'string') {
    return value.id
  }
  return undefined
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}
