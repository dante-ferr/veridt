import { describe, expect, it } from 'vitest'
import { outcomeForResponse } from './reservation-response'

describe('outcomeForResponse', () => {
  it('maps created and existing open reservations to reserved', () => {
    expect(outcomeForResponse({ httpStatus: 201, reservationStatus: 'reserved' })).toBe('reserved')
    expect(outcomeForResponse({ httpStatus: 200, reservationStatus: 'reserved' })).toBe('reserved')
  })

  it('does not reuse a reservation that was already settled', () => {
    expect(outcomeForResponse({ httpStatus: 200, reservationStatus: 'refunded' })).toBe('unavailable')
    expect(outcomeForResponse({ httpStatus: 200, reservationStatus: 'consumed' })).toBe('unavailable')
  })

  it('maps expected refusals', () => {
    expect(outcomeForResponse({ httpStatus: 409, reservationStatus: null })).toBe('insufficient_balance')
    expect(outcomeForResponse({ httpStatus: 403, reservationStatus: null })).toBe('forbidden')
  })

  it('treats every other status as unavailable', () => {
    for (const httpStatus of [400, 401, 404, 422, 500, 502, 503]) {
      expect(outcomeForResponse({ httpStatus, reservationStatus: null })).toBe('unavailable')
    }
  })
})
