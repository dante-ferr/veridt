import { Injectable } from '@nestjs/common'
import type { Membership } from '../../generated/client'
import { MembershipRepository, type StoredMembership } from '../application/membership-repository'
import type { OrganizationRole } from '../domain/organization'
import { PrismaTransaction } from './prisma-transaction'

function toMembership(row: Membership): StoredMembership {
  return {
    accountId: row.accountId,
    organizationId: row.organizationId,
    role: row.role as OrganizationRole,
    joinedAt: row.createdAt,
  }
}

@Injectable()
export class PrismaMembershipRepository extends MembershipRepository {
  constructor(private readonly transaction: PrismaTransaction) {
    super()
  }

  async findByAccount(input: { accountId: string }): Promise<StoredMembership | null> {
    const row = await this.transaction.client.membership.findUnique({ where: { accountId: input.accountId } })
    return row ? toMembership(row) : null
  }

  async find(input: { accountId: string; organizationId: string }): Promise<StoredMembership | null> {
    const row = await this.transaction.client.membership.findFirst({
      where: { accountId: input.accountId, organizationId: input.organizationId },
    })
    return row ? toMembership(row) : null
  }

  async listByOrganization(input: { organizationId: string }): Promise<StoredMembership[]> {
    const rows = await this.transaction.client.membership.findMany({
      where: { organizationId: input.organizationId },
      orderBy: { createdAt: 'asc' },
    })
    return rows.map(toMembership)
  }

  countAdmins(input: { organizationId: string }): Promise<number> {
    return this.transaction.client.membership.count({
      where: { organizationId: input.organizationId, role: 'admin' },
    })
  }

  // ON CONFLICT keeps a failed insert from aborting the surrounding transaction.
  async add(input: {
    accountId: string
    organizationId: string
    role: OrganizationRole
    createdAt: Date
  }): Promise<boolean> {
    const inserted = await this.transaction.client.$executeRaw`
      INSERT INTO memberships (account_id, organization_id, role, created_at)
      VALUES (${input.accountId}, ${input.organizationId}, ${input.role}, ${input.createdAt})
      ON CONFLICT (account_id) DO NOTHING`
    return inserted === 1
  }

  async changeRole(input: { accountId: string; organizationId: string; role: OrganizationRole }): Promise<void> {
    await this.transaction.client.membership.updateMany({
      where: { accountId: input.accountId, organizationId: input.organizationId },
      data: { role: input.role },
    })
  }

  async remove(input: { accountId: string; organizationId: string }): Promise<void> {
    await this.transaction.client.membership.deleteMany({
      where: { accountId: input.accountId, organizationId: input.organizationId },
    })
  }
}
