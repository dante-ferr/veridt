import type { ReservationStatus, SettledStatus, WalletOwner } from '../domain/reservation'

export type Reservation = WalletOwner & {
  recordId: string
  amount: number
  status: ReservationStatus
  actorId: string
}

export abstract class ReservationRepository {
  abstract find(input: { recordId: string }): Promise<Reservation | null>
  /** Returns false, writing nothing, when the record already has a reservation. */
  abstract create(input: WalletOwner & { recordId: string; amount: number; actorId: string }): Promise<boolean>
  /** Moves a reserved reservation to the given status. Returns null when it is not reserved or does not exist. */
  abstract settle(input: { recordId: string; status: SettledStatus; settledAt: Date }): Promise<Reservation | null>
}
