import type { Billing } from '../domain/catalog'
import type { StoredOrder } from './credit-store'

export type OrderView = {
  id: string
  packageName: string
  creditCount: number
  pricePerCreditCents: number
  totalCents: number
  state: string
  billing: Billing
  createdAt: string
}

export function present(order: StoredOrder): OrderView {
  return {
    id: order.id,
    packageName: order.packageName,
    creditCount: order.creditCount,
    pricePerCreditCents: order.pricePerCreditCents,
    totalCents: order.totalCents,
    state: order.state,
    billing: order.billing,
    createdAt: order.createdAt.toISOString(),
  }
}
