import { Injectable } from '@nestjs/common'
import { creditCost, type OwnerType, type ReservationKind, type ReservationStatus } from '../domain/reservation'
import { LedgerRepository } from './ledger-repository'
import { ReservationRepository } from './reservation-repository'
import { Transaction } from './transaction'
import { WalletRepository } from './wallet-repository'

export type ReserveCreditOutcome =
  | { outcome: 'created' }
  | { outcome: 'existing'; status: ReservationStatus }
  | { outcome: 'insufficient_balance' }

class InsufficientBalance extends Error {}

@Injectable()
export class ReserveCredit {
  constructor(
    private readonly reservations: ReservationRepository,
    private readonly wallets: WalletRepository,
    private readonly ledger: LedgerRepository,
    private readonly transaction: Transaction,
  ) {}

  async execute(input: {
    recordId: string
    kind: ReservationKind
    ownerType: OwnerType
    ownerId: string
    actorId: string
  }): Promise<ReserveCreditOutcome> {
    const existing = await this.reservations.find({ recordId: input.recordId })
    if (existing) return { outcome: 'existing', status: existing.status }

    const amount = creditCost(input.kind)
    const owner = { ownerType: input.ownerType, ownerId: input.ownerId }
    try {
      const created = await this.transaction.run(async () => {
        const inserted = await this.reservations.create({
          ...owner,
          recordId: input.recordId,
          amount,
          actorId: input.actorId,
        })
        if (!inserted) return false
        if (!(await this.wallets.debitIfAvailable({ ...owner, amount }))) throw new InsufficientBalance()
        await this.ledger.append({
          ...owner,
          kind: 'reservation',
          amount: -amount,
          orderId: null,
          recordId: input.recordId,
          actorId: input.actorId,
        })
        return true
      })
      if (created) return { outcome: 'created' }
    } catch (error) {
      if (error instanceof InsufficientBalance) return { outcome: 'insufficient_balance' }
      throw error
    }
    const winner = await this.reservations.find({ recordId: input.recordId })
    return { outcome: 'existing', status: winner?.status ?? 'reserved' }
  }
}
