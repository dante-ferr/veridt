import { describe, expect, it } from 'vitest'
import { AccountDirectoryUnavailable } from '../application/account-directory'
import { fullNameForResponse } from './account-response'

describe('fullNameForResponse', () => {
  it('returns the full name', () => {
    expect(fullNameForResponse({ httpStatus: 200, fullName: 'Ada Lovelace' })).toBe('Ada Lovelace')
  })

  it('treats a missing name, an unknown account or any other status as unavailable', () => {
    expect(() => fullNameForResponse({ httpStatus: 200, fullName: '' })).toThrow(AccountDirectoryUnavailable)
    expect(() => fullNameForResponse({ httpStatus: 200, fullName: undefined })).toThrow(AccountDirectoryUnavailable)
    expect(() => fullNameForResponse({ httpStatus: 404, fullName: null })).toThrow(AccountDirectoryUnavailable)
    expect(() => fullNameForResponse({ httpStatus: 401, fullName: null })).toThrow(AccountDirectoryUnavailable)
  })
})
