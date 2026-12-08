import { Injectable } from '@nestjs/common'
import { isUsable } from '../domain/organization'
import { AccountDirectory } from './account-directory'
import { InviteRepository, type StoredInvite } from './invite-repository'
import { InviteTokens } from './invite-tokens'
import { OrganizationRepository } from './organization-repository'
import { fail, ok, type Result } from './result'

const inviteExpired = () => fail('invite_expired', 'This invite has expired or is no longer valid.', 404)

// The checks shared by previewing and accepting an invite.
@Injectable()
export class ResolveInvite {
  constructor(
    private readonly invites: InviteRepository,
    private readonly tokens: InviteTokens,
    private readonly accounts: AccountDirectory,
    private readonly organizations: OrganizationRepository,
  ) {}

  async execute(input: {
    accountId: string
    token: string
    now: Date
  }): Promise<Result<{ invite: StoredInvite; organizationName: string }>> {
    const invite = await this.invites.findByTokenHmac({ tokenHmac: this.tokens.hash({ token: input.token }) })
    if (!invite || !isUsable(invite, input.now)) return inviteExpired()
    const account = await this.accounts.findById({ id: input.accountId })
    if (!account || account.email.toLowerCase() !== invite.email) {
      return fail('invite_wrong_account', 'This invite was sent to another account.', 403)
    }
    const organization = await this.organizations.find({ id: invite.organizationId })
    if (!organization) return inviteExpired()
    return ok({ invite, organizationName: organization.name })
  }
}
