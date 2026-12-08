import type { OrganizationRole } from '../domain/organization'

export type StoredInvite = {
  id: string
  organizationId: string
  email: string
  role: OrganizationRole
  expiresAt: Date
  acceptedAt: Date | null
  cancelledAt: Date | null
}

export abstract class InviteRepository {
  abstract create(input: {
    id: string
    organizationId: string
    email: string
    role: OrganizationRole
    tokenHmac: string
    expiresAt: Date
    invitedBy: string
    createdAt: Date
  }): Promise<void>
  abstract cancelPending(input: { organizationId: string; email: string; now: Date }): Promise<void>
  abstract listPending(input: { organizationId: string }): Promise<StoredInvite[]>
  abstract findPending(input: { id: string; organizationId: string }): Promise<StoredInvite | null>
  abstract findByTokenHmac(input: { tokenHmac: string }): Promise<StoredInvite | null>
  // The three writes below return false when the invite is no longer pending.
  abstract renew(input: { id: string; organizationId: string; tokenHmac: string; expiresAt: Date }): Promise<boolean>
  abstract cancel(input: { id: string; organizationId: string; now: Date }): Promise<boolean>
  abstract markAccepted(input: { id: string; now: Date }): Promise<boolean>
}
