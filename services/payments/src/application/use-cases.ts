import { Injectable } from '@nestjs/common'
import { freezePackage, type PackageOffer } from '../domain/catalog'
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

  async execute(accountId: string): Promise<OrderView[]> {
    const orders = await this.store.listOrders({ ownerType: 'account', ownerId: accountId })
    return orders.map(present)
  }
}

@Injectable()
export class GetCreditOrder {
  constructor(private readonly store: CreditStore) {}

  async execute(accountId: string, id: string): Promise<Result<OrderView>> {
    const order = await this.store.findOrder({ ownerType: 'account', ownerId: accountId, id })
    if (!order) return fail('not_found', 'Order not found.', 404)
    return ok(present(order))
  }
}
