import { Injectable } from '@nestjs/common'
import type { OrganizationRole } from '../domain/organization'
import { MembershipRepository } from './membership-repository'

@Injectable()
export class FindMemberRole {
  constructor(private readonly memberships: MembershipRepository) {}

  async execute(input: { organizationId: string; accountId: string }): Promise<OrganizationRole | null> {
    const membership = await this.memberships.find(input)
    return membership ? membership.role : null
  }
}
