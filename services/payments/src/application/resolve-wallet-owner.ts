import { Injectable } from '@nestjs/common'
import type { WalletOwner } from '../domain/reservation'
import { mayUseOrganizationWallet } from '../domain/wallet-access'
import { MembershipDirectory, MembershipUnavailable } from './membership-directory'

export type WalletOwnerRefusal = 'not_member' | 'forbidden' | 'unavailable'

export type WalletOwnerResolution =
  | { outcome: 'resolved'; owner: WalletOwner }
  | { outcome: 'refused'; reason: WalletOwnerRefusal }

@Injectable()
export class ResolveWalletOwner {
  constructor(private readonly memberships: MembershipDirectory) {}

  async execute(input: {
    accountId: string
    organizationId: string | null
    accessToken: string
  }): Promise<WalletOwnerResolution> {
    if (!input.organizationId) {
      return { outcome: 'resolved', owner: { ownerType: 'account', ownerId: input.accountId } }
    }
    let role: string | null
    try {
      role = await this.memberships.roleOf({
        organizationId: input.organizationId,
        accountId: input.accountId,
        accessToken: input.accessToken,
      })
    } catch (error) {
      if (error instanceof MembershipUnavailable) return { outcome: 'refused', reason: 'unavailable' }
      throw error
    }
    if (role === null) return { outcome: 'refused', reason: 'not_member' }
    if (!mayUseOrganizationWallet(role)) return { outcome: 'refused', reason: 'forbidden' }
    return { outcome: 'resolved', owner: { ownerType: 'organization', ownerId: input.organizationId } }
  }
}
