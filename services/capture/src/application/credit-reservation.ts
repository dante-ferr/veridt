import type { RecordKind } from '@veridt/events'

export type ReservationOutcome = 'reserved' | 'insufficient_balance' | 'forbidden' | 'unavailable'

export abstract class CreditReservationPort {
  // Repeating the call for the same record returns the existing reservation.
  // The credit amount is decided by the credits service.
  abstract reserve(input: {
    recordId: string
    kind: RecordKind
    accessToken: string
    organizationId: string | null
  }): Promise<ReservationOutcome>
}
