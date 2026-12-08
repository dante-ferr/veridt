import type { OrganizationRole } from '@veridt/events'

export type { OrganizationRole }

export const ORGANIZATION_ROLES: readonly OrganizationRole[] = ['admin', 'employee', 'consultant']

export const INVITE_TTL_MS = 7 * 24 * 60 * 60 * 1000

export type Permission = 'manage_members' | 'buy_credits' | 'record_with_wallet' | 'read_archive'

// ADR-012 decision 6. A new role or permission is a new row or entry, not a new branch.
export const rolePermissions: Record<OrganizationRole, readonly Permission[]> = {
  admin: ['manage_members', 'buy_credits', 'record_with_wallet', 'read_archive'],
  employee: ['buy_credits', 'record_with_wallet', 'read_archive'],
  consultant: ['read_archive'],
}

export function can(role: OrganizationRole, permission: Permission): boolean {
  return rolePermissions[role].includes(permission)
}

export function isAcceptableOrganizationName(name: string): boolean {
  const trimmed = name.trim()
  return trimmed.length >= 3 && trimmed.length <= 120 && !/[\u0000-\u001F]/.test(trimmed)
}

export function inviteExpiry(issuedAt: Date): Date {
  return new Date(issuedAt.getTime() + INVITE_TTL_MS)
}

export function isExpired(expiresAt: Date, now: Date): boolean {
  return expiresAt.getTime() <= now.getTime()
}

export type InviteState = { expiresAt: Date; acceptedAt: Date | null; cancelledAt: Date | null }

export function isPending(invite: Pick<InviteState, 'acceptedAt' | 'cancelledAt'>): boolean {
  return invite.acceptedAt === null && invite.cancelledAt === null
}

export function isUsable(invite: InviteState, now: Date): boolean {
  return isPending(invite) && !isExpired(invite.expiresAt, now)
}

// A change that removes the only admin: the target is an admin and ends up not being one.
export function leavesWithoutAdmin(input: {
  targetRole: OrganizationRole
  newRole: OrganizationRole | null
  adminCount: number
}): boolean {
  return input.targetRole === 'admin' && input.newRole !== 'admin' && input.adminCount <= 1
}
