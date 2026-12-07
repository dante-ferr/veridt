import { randomUUID } from 'node:crypto'
import { Injectable } from '@nestjs/common'
import { LedgerRepository, type LedgerKind } from '../application/ledger-repository'
import type { WalletOwner } from '../domain/reservation'
import { PrismaTransaction } from './prisma-transaction'

@Injectable()
export class PrismaLedgerRepository extends LedgerRepository {
  constructor(private readonly transaction: PrismaTransaction) {
    super()
  }

  async append(
    input: WalletOwner & {
      kind: LedgerKind
      amount: number
      orderId: string | null
      recordId: string | null
      actorId: string
    },
  ): Promise<void> {
    await this.transaction.client.ledgerEntry.create({
      data: {
        id: randomUUID(),
        ownerType: input.ownerType,
        ownerId: input.ownerId,
        kind: input.kind,
        amount: input.amount,
        orderId: input.orderId,
        recordId: input.recordId,
        actorId: input.actorId,
        createdAt: new Date(),
      },
    })
  }
}
