import { Injectable } from '@nestjs/common'
import { ReservationRepository } from './reservation-repository'

@Injectable()
export class ConsumeReservation {
  constructor(private readonly reservations: ReservationRepository) {}

  async execute(input: { recordId: string }): Promise<{ outcome: 'consumed' | 'ignored' }> {
    const settled = await this.reservations.settle({
      recordId: input.recordId,
      status: 'consumed',
      settledAt: new Date(),
    })
    return { outcome: settled ? 'consumed' : 'ignored' }
  }
}
