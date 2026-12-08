import { Injectable } from '@nestjs/common'
import { AccountDirectory } from './account-directory'
import { authorize } from './authorize'
import { MembershipRepository } from './membership-repository'
import type { OrganizationMemberView } from './organization-views'
import { ok, type Result } from './result'

@Injectable()
export class ListMembers {
  constructor(
    private readonly memberships: MembershipRepository,
    private readonly accounts: AccountDirectory,
  ) {}

  async execute(input: { actorId: string }): Promise<Result<OrganizationMemberView[]>> {
    const actor = authorize(await this.memberships.findByAccount({ accountId: input.actorId }), 'manage_members')
    if (!actor.ok) return actor
    const members = await this.memberships.listByOrganization({ organizationId: actor.value.organizationId })
    const accounts = await this.accounts.listByIds({ ids: members.map((member) => member.accountId) })
    const byId = new Map(accounts.map((account) => [account.id, account]))
    const views: OrganizationMemberView[] = []
    for (const member of members) {
      const account = byId.get(member.accountId)
      if (!account) continue
      views.push({
        id: member.accountId,
        fullName: account.fullName,
        email: account.email,
        role: member.role,
        joinedAt: member.joinedAt.toISOString(),
      })
    }
    return ok(views)
  }
}
