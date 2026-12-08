import { randomUUID } from 'node:crypto'
import { Injectable } from '@nestjs/common'
import { BILLING_RECORDED, billingError, freezePackage, type Billing } from '../domain/catalog'
import type { WalletOwner } from '../domain/reservation'
import { AccountDirectory, AccountDirectoryUnavailable } from './account-directory'
import { CreditStore, type StoredOrder } from './credit-store'
import { LedgerRepository } from './ledger-repository'
import { present, type OrderView } from './order-view'
import { fail, ok, type Result } from './result'
import { Transaction } from './transaction'
import { WalletRepository } from './wallet-repository'

const billingMessages: Record<string, string> = {
  invalid_name: 'Enter the billing name.',
  invalid_email: 'Enter a valid billing email.',
  invalid_phone: 'Enter a valid phone number.',
  invalid_cpf: 'Enter a valid CPF.',
  invalid_postal_code: 'Enter the postal code with 8 digits.',
  invalid_address: 'Enter the street, number, district, and city.',
  invalid_region: 'Enter the state as two letters.',
}

const UNAVAILABLE = Symbol('unavailable')

@Injectable()
export class RecordCreditOrder {
  constructor(
    private readonly store: CreditStore,
    private readonly wallets: WalletRepository,
    private readonly ledger: LedgerRepository,
    private readonly transaction: Transaction,
    private readonly accounts: AccountDirectory,
  ) {}

  async execute(
    input: { owner: WalletOwner; buyerId: string; packageId: string; billing: Billing },
    now: Date,
  ): Promise<Result<OrderView>> {
    const problem = billingError(input.billing)
    if (problem) return fail(problem, billingMessages[problem] ?? 'Check the billing fields.', 400)
    const offer = await this.store.findActivePackage(input.packageId)
    if (!offer) return fail('unknown_package', 'Choose an available credit package.', 404)
    const buyerName = await this.buyerNameFor(input.owner, input.buyerId)
    if (buyerName === UNAVAILABLE) return fail('unavailable', 'The purchase could not be recorded right now. Try again.', 503)
    const frozen = freezePackage(offer)
    const order: StoredOrder = {
      id: randomUUID(),
      ownerType: input.owner.ownerType,
      ownerId: input.owner.ownerId,
      buyerId: input.buyerId,
      buyerName,
      packageId: offer.id,
      packageName: frozen.packageName,
      creditCount: frozen.creditCount,
      pricePerCreditCents: frozen.pricePerCreditCents,
      totalCents: frozen.totalCents,
      state: BILLING_RECORDED,
      billing: input.billing,
      createdAt: now,
    }
    const owner = input.owner
    await this.transaction.run(async () => {
      await this.store.saveOrder(order)
      await this.ledger.append({
        ...owner,
        kind: 'purchase',
        amount: order.creditCount,
        orderId: order.id,
        recordId: null,
        actorId: input.buyerId,
      })
      await this.wallets.credit({ ...owner, amount: order.creditCount })
    })
    return ok(present(order))
  }

  // Organization orders keep the buyer's name; personal purchases never need identity.
  private async buyerNameFor(owner: WalletOwner, buyerId: string): Promise<string | null | typeof UNAVAILABLE> {
    if (owner.ownerType !== 'organization') return null
    try {
      return await this.accounts.fullNameOf({ accountId: buyerId })
    } catch (error) {
      if (error instanceof AccountDirectoryUnavailable) return UNAVAILABLE
      throw error
    }
  }
}
