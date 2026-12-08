import { Injectable } from '@nestjs/common'
import { OrganizationRepository } from '../application/organization-repository'
import { PrismaTransaction } from './prisma-transaction'

@Injectable()
export class PrismaOrganizationRepository extends OrganizationRepository {
  constructor(private readonly transaction: PrismaTransaction) {
    super()
  }

  async create(input: { id: string; name: string; createdBy: string; createdAt: Date }): Promise<void> {
    await this.transaction.client.organization.create({ data: input })
  }

  async find(input: { id: string }): Promise<{ id: string; name: string } | null> {
    const row = await this.transaction.client.organization.findUnique({ where: { id: input.id } })
    return row ? { id: row.id, name: row.name } : null
  }

  async lock(input: { id: string }): Promise<boolean> {
    const rows = await this.transaction.client.$queryRaw<{ id: string }[]>`
      SELECT id FROM organizations WHERE id = ${input.id} FOR UPDATE`
    return rows.length === 1
  }
}
