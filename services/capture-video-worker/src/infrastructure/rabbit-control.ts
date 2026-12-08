import { randomUUID } from 'node:crypto'
import amqp, { type Channel, type ConsumeMessage } from 'amqplib'
import { z } from 'zod'

const allocationQueue = 'capture.video.allocate'
const controlExchange = 'veridt.video'

const request = z.object({
  recordId: z.string().uuid(),
  accountId: z.string().min(1),
  organizationId: z.string().min(1).nullable(),
  url: z.string().url(),
  title: z.string().min(1),
})

export type SessionHandlers = {
  open(info: z.infer<typeof request>): Promise<void>
  close(reason: 'concluded' | 'cancelled'): void
}

// Takes one request and stops listening for more: the worker is single use (ADR-004).
export async function takeOneRequest(url: string, handlers: SessionHandlers): Promise<void> {
  let taken = false
  while (!taken) {
    try {
      await new Promise<void>((resolve, reject) => {
        listen(url, handlers, () => (taken = true)).then((connection) => {
          connection.on('close', () => resolve())
          connection.on('error', () => resolve())
        }, reject)
      })
    } catch (error) {
      console.log(JSON.stringify({ msg: 'broker_retry', type: error instanceof Error ? error.name : 'error' }))
    }
    if (!taken) await new Promise((resolve) => setTimeout(resolve, 1000))
  }
}

async function listen(url: string, handlers: SessionHandlers, onTaken: () => void) {
  const connection = await amqp.connect(url)
  const channel = await connection.createChannel()
  await channel.assertQueue(allocationQueue, { durable: false })
  await channel.assertExchange(controlExchange, 'direct', { durable: true })
  await channel.prefetch(1)
  // Chosen here: a queued request is delivered before consume() returns the broker's tag.
  const consumerTag = randomUUID()
  await channel.consume(allocationQueue, (message) => {
    if (!message) return
    onTaken()
    serve(channel, consumerTag, message, handlers).catch((error: unknown) => {
      console.log(JSON.stringify({ msg: 'session_failed', type: error instanceof Error ? error.name : 'error' }))
      // It no longer listens, so it has to start over.
      setTimeout(() => process.exit(0), 1000)
    })
  }, { consumerTag })
  return connection
}

async function serve(channel: Channel, consumerTag: string, message: ConsumeMessage, handlers: SessionHandlers) {
  const reply = (answer: 'accepted' | 'opened' | 'failed') => {
    const { replyTo } = message.properties
    if (replyTo) channel.sendToQueue(replyTo, Buffer.from(answer))
  }
  // Acknowledged only after cancelling, or the broker would hand over the next request first.
  await channel.cancel(consumerTag)
  channel.ack(message)
  const info = request.parse(JSON.parse(message.content.toString('utf8')))
  const { queue } = await channel.assertQueue('', { exclusive: true })
  await channel.bindQueue(queue, controlExchange, info.recordId)
  await channel.consume(
    queue,
    (control) => {
      const reason = control?.content.toString()
      if (reason === 'concluded' || reason === 'cancelled') handlers.close(reason)
    },
    { noAck: true },
  )
  reply('accepted')
  await handlers.open(info).then(
    () => reply('opened'),
    (error: unknown) => {
      reply('failed')
      throw error
    },
  )
}
