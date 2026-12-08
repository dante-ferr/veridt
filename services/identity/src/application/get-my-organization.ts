import { Injectable } from '@nestjs/common'
import { MembershipRepository } from './membership-repository'
import { OrganizationRepository } from './organization-repository'
import type { MyOrganizationView } from './organization-views'
import { fail, ok, type Result } from './result'

@Injectable()
export class GetMyOrganization {
  constructor(
    private readonly memberships: MembershipRepository,
    private readonly organizations: OrganizationRepository,
  ) {}

  async execute(input: { actorId: string }): Promise<Result<MyOrganizationView>> {
    const membership = await this.memberships.findByAccount({ accountId: input.actorId })
    if (!membership) return fail('not_member', 'You do not belong to an organization.', 404)
    const organization = await this.organizations.find({ id: membership.organizationId })
    if (!organization) return fail('not_member', 'You do not belong to an organization.', 404)
    return ok({ id: organization.id, name: organization.name, role: membership.role })
  }
}
