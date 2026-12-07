import { Injectable } from '@nestjs/common'
import { ReservationRepository, type Reservation } from '../application/reservation-repository'
import {
  settleableFrom,
  type OwnerType,
  type ReservationStatus,
  type SettledStatus,
  type WalletOwner,
} from '../domain/reservation'
import { PrismaTransaction } from './prisma-transaction'

@Injectable()
export class PrismaReservationRepository extends ReservationRepository {
  constructor(private readonly transaction: PrismaTransaction) {
    super()
  }

  async find(input: { recordId: string }): Promise<Reservation | null> {
    const row = await this.transaction.client.creditReservation.findUnique({ where: { recordId: input.recordId } })
    return row ? toReservation(row) : null
  }

  async create(input: WalletOwner & { recordId: string; amount: number; actorId: string }): Promise<boolean> {
    const result = await this.transaction.client.creditReservation.createMany({
      data: [
        {
          recordId: input.recordId,
          ownerType: input.ownerType,
          ownerId: input.ownerId,
          amount: input.amount,
          status: settleableFrom,
          actorId: input.actorId,
          createdAt: new Date(),
        },
      ],
      skipDuplicates: true,
    })
    return result.count === 1
  }

  async settle(input: { recordId: string; status: SettledStatus; settledAt: Date }): Promise<Reservation | null> {
    const client = this.transaction.client
    const moved = await client.creditReservation.updateMany({
      where: { recordId: input.recordId, status: settleableFrom },
      data: { status: input.status, settledAt: input.settledAt },
    })
    if (moved.count !== 1) return null
    const row = await client.creditReservation.findUnique({ where: { recordId: input.recordId } })
    return row ? toReservation(row) : null
  }
}

function toReservation(row: {
  recordId: string
  ownerType: string
  ownerId: string
  amount: number
  status: string
  actorId: string
}): Reservation {
  return {
    recordId: row.recordId,
    ownerType: row.ownerType as OwnerType,
    ownerId: row.ownerId,
    amount: row.amount,
    status: row.status as ReservationStatus,
    actorId: row.actorId,
  }
}
