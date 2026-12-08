import { describe, expect, it } from 'vitest'
import { MembershipUnavailable } from '../application/membership-directory'
import { roleForResponse } from './membership-response'

describe('roleForResponse', () => {
  it('returns the role of a member', () => {
    expect(roleForResponse({ httpStatus: 200, role: 'admin' })).toBe('admin')
    expect(roleForResponse({ httpStatus: 200, role: 'employee' })).toBe('employee')
    expect(roleForResponse({ httpStatus: 200, role: 'consultant' })).toBe('consultant')
  })

  it('returns null when the account is not a member', () => {
    expect(roleForResponse({ httpStatus: 404, role: null })).toBeNull()
  })

  it('treats an unknown role or any other status as unavailable', () => {
    expect(() => roleForResponse({ httpStatus: 200, role: 'owner' })).toThrow(MembershipUnavailable)
    expect(() => roleForResponse({ httpStatus: 200, role: undefined })).toThrow(MembershipUnavailable)
    expect(() => roleForResponse({ httpStatus: 401, role: null })).toThrow(MembershipUnavailable)
    expect(() => roleForResponse({ httpStatus: 403, role: null })).toThrow(MembershipUnavailable)
  })
})
