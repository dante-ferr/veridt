import type { Billing, PackageOffer } from '../domain/catalog'
import type { OwnerType, WalletOwner } from '../domain/reservation'

export type StoredOrder = {
  id: string
  ownerType: OwnerType
  ownerId: string
  buyerId: string
  buyerName: string | null
  packageId: string
  packageName: string
  creditCount: number
  pricePerCreditCents: number
  totalCents: number
  state: string
  billing: Billing
  createdAt: Date
}

export abstract class CreditStore {
  abstract listActivePackages(): Promise<PackageOffer[]>
  abstract findActivePackage(id: string): Promise<PackageOffer | null>
  abstract saveOrder(order: StoredOrder): Promise<void>
  abstract listOrders(owner: WalletOwner): Promise<StoredOrder[]>
  abstract findOrder(input: WalletOwner & { id: string }): Promise<StoredOrder | null>
}
