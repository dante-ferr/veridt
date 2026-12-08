import type { OrganizationRole } from '../domain/organization'

export type StoredMembership = {
  accountId: string
  organizationId: string
  role: OrganizationRole
  joinedAt: Date
}

export abstract class MembershipRepository {
  abstract findByAccount(input: { accountId: string }): Promise<StoredMembership | null>
  abstract find(input: { accountId: string; organizationId: string }): Promise<StoredMembership | null>
  abstract listByOrganization(input: { organizationId: string }): Promise<StoredMembership[]>
  abstract countAdmins(input: { organizationId: string }): Promise<number>
  // False when the account already belongs to an organization (one membership per account).
  abstract add(input: {
    accountId: string
    organizationId: string
    role: OrganizationRole
    createdAt: Date
  }): Promise<boolean>
  abstract changeRole(input: { accountId: string; organizationId: string; role: OrganizationRole }): Promise<void>
  abstract remove(input: { accountId: string; organizationId: string }): Promise<void>
}
