import CircuitBreaker from 'opossum'
import { MembershipDirectory, MembershipUnavailable, type OrganizationRole } from '../application/membership-directory'
import { roleForResponse, type MembershipResponse } from './membership-response'

type RoleOfInput = Parameters<MembershipDirectory['roleOf']>[0]

export class HttpMembershipDirectory extends MembershipDirectory {
  private readonly breaker: CircuitBreaker<[RoleOfInput], MembershipResponse>

  constructor(
    private readonly identityUrl: string,
    private readonly serviceToken: string,
  ) {
    super()
    this.breaker = new CircuitBreaker((input: RoleOfInput) => this.get(input), {
      timeout: 2000,
      errorThresholdPercentage: 50,
      resetTimeout: 10000,
      volumeThreshold: 5,
    })
  }

  async roleOf(input: RoleOfInput): Promise<OrganizationRole | null> {
    try {
      return roleForResponse(await this.breaker.fire(input))
    } catch (error) {
      console.error(JSON.stringify({ msg: 'membership_unavailable', reason: reason(error) }))
      throw new MembershipUnavailable()
    }
  }

  // Resolves the status of any answer below 500, so "not a member" does not trip the breaker.
  private async get(input: RoleOfInput): Promise<MembershipResponse> {
    const url = `${this.identityUrl}/internal/v1/organizations/${encodeURIComponent(input.organizationId)}/members/${encodeURIComponent(input.accountId)}`
    const response = await fetch(url, {
      headers: {
        'x-service-token': this.serviceToken,
        authorization: `Bearer ${input.accessToken}`,
      },
    })
    if (response.status >= 500) throw new Error(`identity_status_${response.status}`)
    const body = (await response.json().catch(() => null)) as { role?: unknown } | null
    return { httpStatus: response.status, role: body?.role }
  }
}

function reason(error: unknown): string {
  const code = (error as { code?: string }).code
  return code ?? (error instanceof Error ? error.message : 'unknown')
}
