import { Injectable } from '@nestjs/common'
import type { OrganizationInvite } from '../../generated/client'
import { InviteRepository, type StoredInvite } from '../application/invite-repository'
import type { OrganizationRole } from '../domain/organization'
import { PrismaTransaction } from './prisma-transaction'

function toInvite(row: OrganizationInvite): StoredInvite {
  return {
    id: row.id,
    organizationId: row.organizationId,
    email: row.email,
    role: row.role as OrganizationRole,
    expiresAt: row.expiresAt,
    acceptedAt: row.acceptedAt,
    cancelledAt: row.cancelledAt,
  }
}

const pending = { acceptedAt: null, cancelledAt: null }

@Injectable()
export class PrismaInviteRepository extends InviteRepository {
  constructor(private readonly transaction: PrismaTransaction) {
    super()
  }

  async create(input: {
    id: string
    organizationId: string
    email: string
    role: OrganizationRole
    tokenHmac: string
    expiresAt: Date
    invitedBy: string
    createdAt: Date
  }): Promise<void> {
    await this.transaction.client.organizationInvite.create({ data: input })
  }

  async cancelPending(input: { organizationId: string; email: string; now: Date }): Promise<void> {
    await this.transaction.client.organizationInvite.updateMany({
      where: { organizationId: input.organizationId, email: input.email, ...pending },
      data: { cancelledAt: input.now },
    })
  }

  async listPending(input: { organizationId: string }): Promise<StoredInvite[]> {
    const rows = await this.transaction.client.organizationInvite.findMany({
      where: { organizationId: input.organizationId, ...pending },
      orderBy: { createdAt: 'desc' },
    })
    return rows.map(toInvite)
  }

  async findPending(input: { id: string; organizationId: string }): Promise<StoredInvite | null> {
    const row = await this.transaction.client.organizationInvite.findFirst({
      where: { id: input.id, organizationId: input.organizationId, ...pending },
    })
    return row ? toInvite(row) : null
  }

  async findByTokenHmac(input: { tokenHmac: string }): Promise<StoredInvite | null> {
    const row = await this.transaction.client.organizationInvite.findUnique({ where: { tokenHmac: input.tokenHmac } })
    return row ? toInvite(row) : null
  }

  async renew(input: { id: string; organizationId: string; tokenHmac: string; expiresAt: Date }): Promise<boolean> {
    const updated = await this.transaction.client.organizationInvite.updateMany({
      where: { id: input.id, organizationId: input.organizationId, ...pending },
      data: { tokenHmac: input.tokenHmac, expiresAt: input.expiresAt },
    })
    return updated.count === 1
  }

  async cancel(input: { id: string; organizationId: string; now: Date }): Promise<boolean> {
    const updated = await this.transaction.client.organizationInvite.updateMany({
      where: { id: input.id, organizationId: input.organizationId, ...pending },
      data: { cancelledAt: input.now },
    })
    return updated.count === 1
  }

  async markAccepted(input: { id: string; now: Date }): Promise<boolean> {
    const updated = await this.transaction.client.organizationInvite.updateMany({
      where: { id: input.id, ...pending },
      data: { acceptedAt: input.now },
    })
    return updated.count === 1
  }
}
