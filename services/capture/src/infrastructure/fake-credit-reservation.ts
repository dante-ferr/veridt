import { CreditReservationPort, type ReservationOutcome } from '../application/credit-reservation'

// Stands in for the credits service until it can reserve.
export class FakeCreditReservation extends CreditReservationPort {
  constructor(private readonly outcome: ReservationOutcome = 'reserved') {
    super()
  }

  async reserve(): Promise<ReservationOutcome> {
    return this.outcome
  }
}
