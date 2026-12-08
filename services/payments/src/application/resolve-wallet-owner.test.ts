import { describe, expect, it } from 'vitest'
import { MembershipDirectory, MembershipUnavailable, type OrganizationRole } from './membership-directory'
import { ResolveWalletOwner } from './resolve-wallet-owner'

class FakeMembershipDirectory extends MembershipDirectory {
  calls: Array<Parameters<MembershipDirectory['roleOf']>[0]> = []

  constructor(private readonly answer: OrganizationRole | null | 'down') {
    super()
  }

  async roleOf(input: Parameters<MembershipDirectory['roleOf']>[0]): Promise<OrganizationRole | null> {
    this.calls.push(input)
    if (this.answer === 'down') throw new MembershipUnavailable()
    return this.answer
  }
}

const accountId = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
const organizationId = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'

describe('ResolveWalletOwner', () => {
  it('uses the personal wallet without calling the directory', async () => {
    const directory = new FakeMembershipDirectory('down')

    const result = await new ResolveWalletOwner(directory).execute({ accountId, organizationId: null, accessToken: 't' })

    expect(result).toEqual({ outcome: 'resolved', owner: { ownerType: 'account', ownerId: accountId } })
    expect(directory.calls).toHaveLength(0)
  })

  it.each<OrganizationRole>(['admin', 'employee'])('resolves the organization wallet for %s', async (role) => {
    const directory = new FakeMembershipDirectory(role)

    const result = await new ResolveWalletOwner(directory).execute({ accountId, organizationId, accessToken: 'jwt' })

    expect(result).toEqual({ outcome: 'resolved', owner: { ownerType: 'organization', ownerId: organizationId } })
    expect(directory.calls).toEqual([{ organizationId, accountId, accessToken: 'jwt' }])
  })

  it.each([
    ['consultant' as const, 'forbidden'],
    [null, 'not_member'],
    ['down' as const, 'unavailable'],
  ])('refuses when the directory answers %s', async (answer, reason) => {
    const result = await new ResolveWalletOwner(new FakeMembershipDirectory(answer)).execute({
      accountId,
      organizationId,
      accessToken: 't',
    })

    expect(result).toEqual({ outcome: 'refused', reason })
  })
})
