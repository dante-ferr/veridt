import { randomUUID } from 'node:crypto'
import { Injectable } from '@nestjs/common'
import { LedgerRepository } from './ledger-repository'
import { OutboxRepository } from './outbox-repository'
import { ReservationRepository } from './reservation-repository'
import { Transaction } from './transaction'
import { WalletRepository } from './wallet-repository'

@Injectable()
export class RefundReservation {
  constructor(
    private readonly reservations: ReservationRepository,
    private readonly wallets: WalletRepository,
    private readonly ledger: LedgerRepository,
    private readonly outbox: OutboxRepository,
    private readonly transaction: Transaction,
  ) {}

  async execute(input: { recordId: string }): Promise<{ outcome: 'refunded' | 'ignored' }> {
    const now = new Date()
    const refunded = await this.transaction.run(async () => {
      const reservation = await this.reservations.settle({
        recordId: input.recordId,
        status: 'refunded',
        settledAt: now,
      })
      if (!reservation) return false
      const owner = { ownerType: reservation.ownerType, ownerId: reservation.ownerId }
      await this.wallets.credit({ ...owner, amount: reservation.amount })
      await this.ledger.append({
        ...owner,
        kind: 'refund',
        amount: reservation.amount,
        orderId: null,
        recordId: reservation.recordId,
        actorId: reservation.actorId,
      })
      await this.outbox.add({
        type: 'CreditReturned',
        version: 1,
        id: randomUUID(),
        occurredAt: now.toISOString(),
        data: { recordId: reservation.recordId, ...owner, amount: reservation.amount },
      })
      return true
    })
    return { outcome: refunded ? 'refunded' : 'ignored' }
  }
}
