import { describe, expect, it } from 'vitest'
import { canSettle, creditCost } from './reservation'

describe('credit reservation', () => {
  it('costs one credit per record kind', () => {
    expect(creditCost('screenshot')).toBe(1)
    expect(creditCost('navigation_video')).toBe(1)
  })

  it('settles only reservations that are still reserved', () => {
    expect(canSettle('reserved')).toBe(true)
    expect(canSettle('consumed')).toBe(false)
    expect(canSettle('refunded')).toBe(false)
  })
})
