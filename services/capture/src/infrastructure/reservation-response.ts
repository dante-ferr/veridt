import type { ReservationOutcome } from '../application/credit-reservation'

export type ReservationResponse = {
  httpStatus: number
  reservationStatus: string | null
}

export function outcomeForResponse({ httpStatus, reservationStatus }: ReservationResponse): ReservationOutcome {
  if (httpStatus === 200 || httpStatus === 201) {
    // An earlier reservation for this record may already be consumed or refunded; the capture must not start.
    return reservationStatus === 'reserved' ? 'reserved' : 'unavailable'
  }
  if (httpStatus === 409) return 'insufficient_balance'
  if (httpStatus === 403) return 'forbidden'
  return 'unavailable'
}
