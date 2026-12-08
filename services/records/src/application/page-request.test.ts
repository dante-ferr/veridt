import { describe, expect, it } from 'vitest'
import { readPageRequest } from './page-request'

describe('readPageRequest', () => {
  it('has defaults', () => {
    expect(readPageRequest(undefined, undefined)).toEqual({ page: 1, pageSize: 20 })
  })

  it('refuses values out of range', () => {
    expect(readPageRequest('0', undefined)).toBeNull()
    expect(readPageRequest('a', undefined)).toBeNull()
    expect(readPageRequest(undefined, '101')).toBeNull()
  })
})
