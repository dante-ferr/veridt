import { MembershipPort, type OrganizationRole } from '../application/membership'

// Stands in for the identity service until organizations exist there.
export class FakeMembership extends MembershipPort {
  constructor(
    private readonly organizationId: string | undefined,
    private readonly role: OrganizationRole,
  ) {
    super()
  }

  async roleOf(input: { organizationId: string }): Promise<OrganizationRole | null> {
    return input.organizationId === this.organizationId ? this.role : null
  }
}
