import { isExpired, type OrganizationRole } from '../domain/organization'

export type MyOrganizationView = { id: string; name: string; role: OrganizationRole }

export type OrganizationMemberView = {
  id: string
  fullName: string
  email: string
  role: OrganizationRole
  joinedAt: string
}

export type OrganizationInviteView = {
  id: string
  email: string
  role: OrganizationRole
  expiresAt: string
  expired: boolean
}

export type InvitePreviewView = { organizationName: string; role: OrganizationRole; expiresAt: string }

export type InviteAcceptanceView = { organizationId: string; organizationName: string; role: OrganizationRole }

export function inviteView(
  invite: { id: string; email: string; role: OrganizationRole; expiresAt: Date },
  now: Date,
): OrganizationInviteView {
  return {
    id: invite.id,
    email: invite.email,
    role: invite.role,
    expiresAt: invite.expiresAt.toISOString(),
    expired: isExpired(invite.expiresAt, now),
  }
}
