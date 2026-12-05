export type OrganizationRole = 'admin' | 'employee' | 'consultant'

export abstract class MembershipPort {
  // null means the account has no membership in that organization.
  abstract roleOf(input: {
    accountId: string
    organizationId: string
    accessToken: string
  }): Promise<OrganizationRole | null>
}
