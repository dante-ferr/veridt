import type { WalletOwner } from '../domain/reservation'

export type LedgerKind = 'purchase' | 'reservation' | 'refund'

export abstract class LedgerRepository {
  abstract append(
    input: WalletOwner & {
      kind: LedgerKind
      amount: number
      orderId: string | null
      recordId: string | null
      actorId: string
    },
  ): Promise<void>
}
