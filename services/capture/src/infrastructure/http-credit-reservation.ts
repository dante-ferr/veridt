import CircuitBreaker from 'opossum'
import { CreditReservationPort, type ReservationOutcome } from '../application/credit-reservation'
import { outcomeForResponse, type ReservationResponse } from './reservation-response'

type ReserveInput = Parameters<CreditReservationPort['reserve']>[0]

export class HttpCreditReservation extends CreditReservationPort {
  private readonly breaker: CircuitBreaker<[ReserveInput], ReservationResponse>

  constructor(
    private readonly paymentsUrl: string,
    private readonly serviceToken: string,
  ) {
    super()
    this.breaker = new CircuitBreaker((input: ReserveInput) => this.post(input), {
      timeout: 2000,
      errorThresholdPercentage: 50,
      resetTimeout: 10000,
      volumeThreshold: 5,
    })
  }

  async reserve(input: ReserveInput): Promise<ReservationOutcome> {
    try {
      const outcome = outcomeForResponse(await this.breaker.fire(input))
      if (outcome === 'unavailable') console.error(JSON.stringify({ msg: 'credit_reservation_refused' }))
      return outcome
    } catch (error) {
      console.error(JSON.stringify({ msg: 'credit_reservation_unavailable', reason: reason(error) }))
      return 'unavailable'
    }
  }

  // Resolves the status of any answer below 500, so refusals do not trip the breaker.
  private async post(input: ReserveInput): Promise<ReservationResponse> {
    const response = await fetch(`${this.paymentsUrl}/internal/v1/credit-reservations`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-service-token': this.serviceToken,
        authorization: `Bearer ${input.accessToken}`,
        ...(input.organizationId ? { 'x-org-id': input.organizationId } : {}),
      },
      body: JSON.stringify({ recordId: input.recordId, kind: input.kind }),
    })
    if (response.status >= 500) throw new Error(`payments_status_${response.status}`)
    const body = (await response.json().catch(() => null)) as { status?: unknown } | null
    return {
      httpStatus: response.status,
      reservationStatus: typeof body?.status === 'string' ? body.status : null,
    }
  }
}

function reason(error: unknown): string {
  const code = (error as { code?: string }).code
  return code ?? (error instanceof Error ? error.message : 'unknown')
}
