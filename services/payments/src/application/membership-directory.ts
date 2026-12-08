export type OrganizationRole = 'admin' | 'employee' | 'consultant'

// The membership lookup could not be made (identity down, timeout, open circuit, unexpected answer).
// Callers must refuse the organization action; they must never fall back to the personal context.
export class MembershipUnavailable extends Error {
  constructor() {
    super('membership_unavailable')
    this.name = 'MembershipUnavailable'
  }
}

export abstract class MembershipDirectory {
  // Returns the role, null when the account is not a member; throws MembershipUnavailable when identity cannot answer.
  abstract roleOf(input: { organizationId: string; accountId: string; accessToken: string }): Promise<OrganizationRole | null>
}
