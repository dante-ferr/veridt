import { Injectable } from '@nestjs/common'
import { WalletRepository } from './wallet-repository'

@Injectable()
export class GetCreditBalance {
  constructor(private readonly wallets: WalletRepository) {}

  async execute(input: { accountId: string }): Promise<{ available: number }> {
    const available = await this.wallets.balanceOf({ ownerType: 'account', ownerId: input.accountId })
    return { available }
  }
}
