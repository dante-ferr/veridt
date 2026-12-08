import { can, type Permission } from '../domain/organization'
import type { StoredMembership } from './membership-repository'
import { fail, ok, type Result } from './result'

export function authorize(
  membership: StoredMembership | null,
  permission: Permission,
): Result<StoredMembership> {
  if (!membership) return fail('not_member', 'You do not belong to an organization.', 404)
  if (!can(membership.role, permission)) return fail('forbidden', 'Your role does not allow this action.', 403)
  return ok(membership)
}
