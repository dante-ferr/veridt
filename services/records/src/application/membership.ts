export type OrganizationRole = 'admin' | 'employee' | 'consultant'

// The membership lookup could not be made (identity down, timeout, open circuit, unexpected answer).
// Callers must refuse the organization action; they must never fall back to the personal context.
export class MembershipUnavailable extends Error {
  constructor() {
    super('membership_unavailable')
    this.name = 'MembershipUnavailable'
  }
}

// Contract for every implementation: resolve the role, resolve null when the account is not a member
// of the organization, and throw MembershipUnavailable when the lookup cannot be made.
export abstract class MembershipPort {
  abstract roleOf(input: {
    accountId: string
    organizationId: string
    accessToken: string
  }): Promise<OrganizationRole | null>
}
