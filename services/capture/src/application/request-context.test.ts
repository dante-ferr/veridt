import { describe, expect, it } from 'vitest'
import { resolveContext } from './request-context'

const membership = { roleOf: async ({ organizationId }: { organizationId: string }) => (organizationId === 'mine' ? ('employee' as const) : null) }
const base = { accountId: 'account', accessToken: 'token' }

describe('resolveContext', () => {
  it('is personal without an organization id', async () => {
    expect(await resolveContext(membership, { ...base, organizationId: undefined })).toEqual({ accountId: 'account', organizationId: null, role: null })
  })

  it('carries the role of a member', async () => {
    expect((await resolveContext(membership, { ...base, organizationId: 'mine' }))?.role).toBe('employee')
  })

  it('refuses another or an empty organization id', async () => {
    expect(await resolveContext(membership, { ...base, organizationId: 'other' })).toBeNull()
    expect(await resolveContext(membership, { ...base, organizationId: '' })).toBeNull()
  })
})
