import type { WalletOwner } from '../domain/reservation'

export abstract class WalletRepository {
  abstract balanceOf(input: WalletOwner): Promise<number>
  abstract credit(input: WalletOwner & { amount: number }): Promise<void>
  abstract debitIfAvailable(input: WalletOwner & { amount: number }): Promise<boolean>
}
