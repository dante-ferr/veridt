import type { MembershipPort, OrganizationRole } from './membership'

export type RequestContext = {
  accountId: string
  organizationId: string | null
  role: OrganizationRole | null
}

// A failed organization check never falls back to the personal context.
export async function resolveContext(
  membership: MembershipPort,
  input: { accountId: string; organizationId: string | undefined; accessToken: string },
): Promise<RequestContext | null> {
  const { accountId, organizationId, accessToken } = input
  if (organizationId === undefined) return { accountId, organizationId: null, role: null }
  if (!organizationId) return null
  const role = await membership.roleOf({ accountId, organizationId, accessToken })
  return role ? { accountId, organizationId, role } : null
}
