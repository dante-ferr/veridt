import { Injectable } from '@nestjs/common'
import { authorize } from './authorize'
import { InviteRepository } from './invite-repository'
import { MembershipRepository } from './membership-repository'
import { inviteView, type OrganizationInviteView } from './organization-views'
import { ok, type Result } from './result'

@Injectable()
export class ListInvites {
  constructor(
    private readonly memberships: MembershipRepository,
    private readonly invites: InviteRepository,
  ) {}

  async execute(input: { actorId: string; now: Date }): Promise<Result<OrganizationInviteView[]>> {
    const actor = authorize(await this.memberships.findByAccount({ accountId: input.actorId }), 'manage_members')
    if (!actor.ok) return actor
    const pending = await this.invites.listPending({ organizationId: actor.value.organizationId })
    return ok(pending.map((invite) => inviteView(invite, input.now)))
  }
}
