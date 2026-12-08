import { Injectable } from '@nestjs/common'
import type { WalletOwner } from '../domain/reservation'
import { WalletRepository } from './wallet-repository'

@Injectable()
export class GetCreditBalance {
  constructor(private readonly wallets: WalletRepository) {}

  async execute(input: { owner: WalletOwner }): Promise<{ available: number }> {
    const available = await this.wallets.balanceOf(input.owner)
    return { available }
  }
}
