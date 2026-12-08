import { Injectable } from '@nestjs/common'
import { freezePackage, type PackageOffer } from '../domain/catalog'
import type { WalletOwner } from '../domain/reservation'
import { CreditStore } from './credit-store'
import { present, type OrderView } from './order-view'
import { fail, ok, type Result } from './result'

@Injectable()
export class ListCreditPackages {
  constructor(private readonly store: CreditStore) {}

  async execute(): Promise<Array<PackageOffer & { totalCents: number }>> {
    const packages = await this.store.listActivePackages()
    return packages.map((offer) => ({ ...offer, totalCents: freezePackage(offer).totalCents }))
  }
}

@Injectable()
export class ListCreditOrders {
  constructor(private readonly store: CreditStore) {}

  async execute(input: { owner: WalletOwner }): Promise<OrderView[]> {
    const orders = await this.store.listOrders(input.owner)
    return orders.map(present)
  }
}

@Injectable()
export class GetCreditOrder {
  constructor(private readonly store: CreditStore) {}

  async execute(input: { owner: WalletOwner; id: string }): Promise<Result<OrderView>> {
    const order = await this.store.findOrder({ ...input.owner, id: input.id })
    if (!order) return fail('not_found', 'Order not found.', 404)
    return ok(present(order))
  }
}
