import { Injectable } from '@nestjs/common'
import type { CreditReturned } from '@veridt/events'
import type { Prisma } from '../../generated/client'
import { OutboxRepository } from '../application/outbox-repository'
import { PrismaTransaction } from './prisma-transaction'

@Injectable()
export class PrismaOutboxRepository extends OutboxRepository {
  constructor(private readonly transaction: PrismaTransaction) {
    super()
  }

  async add(event: CreditReturned): Promise<void> {
    await this.transaction.client.outbox.create({
      data: {
        id: event.id,
        type: event.type,
        version: event.version,
        occurredAt: new Date(event.occurredAt),
        payload: event as unknown as Prisma.InputJsonValue,
        createdAt: new Date(),
      },
    })
  }
}
