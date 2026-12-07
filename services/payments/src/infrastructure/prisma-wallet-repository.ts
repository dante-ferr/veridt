import { Injectable } from '@nestjs/common'
import { WalletRepository } from '../application/wallet-repository'
import type { WalletOwner } from '../domain/reservation'
import { PrismaTransaction } from './prisma-transaction'

@Injectable()
export class PrismaWalletRepository extends WalletRepository {
  constructor(private readonly transaction: PrismaTransaction) {
    super()
  }

  async balanceOf(input: WalletOwner): Promise<number> {
    const row = await this.transaction.client.walletBalance.findUnique({
      where: { ownerType_ownerId: { ownerType: input.ownerType, ownerId: input.ownerId } },
    })
    return row?.available ?? 0
  }

  async credit(input: WalletOwner & { amount: number }): Promise<void> {
    await this.transaction.client.$executeRaw`
      INSERT INTO wallet_balances (owner_type, owner_id, available)
      VALUES (${input.ownerType}, ${input.ownerId}, ${input.amount})
      ON CONFLICT (owner_type, owner_id)
      DO UPDATE SET available = wallet_balances.available + EXCLUDED.available`
  }

  async debitIfAvailable(input: WalletOwner & { amount: number }): Promise<boolean> {
    const updated = await this.transaction.client.$executeRaw`
      UPDATE wallet_balances SET available = available - ${input.amount}
      WHERE owner_type = ${input.ownerType} AND owner_id = ${input.ownerId} AND available >= ${input.amount}`
    return updated === 1
  }
}
