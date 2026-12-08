import { randomUUID } from 'node:crypto'
import { organizationInviteRequested, type OrganizationInviteRequested } from '@veridt/events'
import type { OrganizationRole } from '../domain/organization'

export function inviteRequestedEvent(input: {
  inviteId: string
  organizationName: string
  email: string
  role: OrganizationRole
  token: string
  expiresAt: Date
  now: Date
}): OrganizationInviteRequested | null {
  const parsed = organizationInviteRequested.safeParse({
    type: 'OrganizationInviteRequested',
    version: 1,
    id: randomUUID(),
    occurredAt: input.now.toISOString(),
    data: {
      inviteId: input.inviteId,
      organizationName: input.organizationName,
      email: input.email,
      role: input.role,
      token: input.token,
      expiresAt: input.expiresAt.toISOString(),
    },
  })
  return parsed.success ? parsed.data : null
}
