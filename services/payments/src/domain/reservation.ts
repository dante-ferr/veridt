export type OwnerType = 'account' | 'organization'
export type ReservationKind = 'screenshot' | 'navigation_video'
export type ReservationStatus = 'reserved' | 'consumed' | 'refunded'
export type SettledStatus = Exclude<ReservationStatus, 'reserved'>

export type WalletOwner = { ownerType: OwnerType; ownerId: string }

const creditCostByKind: Record<ReservationKind, number> = {
  screenshot: 1,
  navigation_video: 1,
}

export const settleableFrom: ReservationStatus = 'reserved'

export function creditCost(kind: ReservationKind): number {
  return creditCostByKind[kind]
}

export function canSettle(status: ReservationStatus): boolean {
  return status === settleableFrom
}
