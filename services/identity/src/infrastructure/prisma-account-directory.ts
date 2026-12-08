import { Injectable } from '@nestjs/common'
import { AccountDirectory, type DirectoryAccount } from '../application/account-directory'
import { PrismaTransaction } from './prisma-transaction'

function toAccount(row: { id: string; email: string; fullName: string }): DirectoryAccount {
  return { id: row.id, email: row.email, fullName: row.fullName }
}

@Injectable()
export class PrismaAccountDirectory extends AccountDirectory {
  constructor(private readonly transaction: PrismaTransaction) {
    super()
  }

  async findByEmail(input: { email: string }): Promise<DirectoryAccount | null> {
    const row = await this.transaction.client.account.findUnique({ where: { email: input.email } })
    return row ? toAccount(row) : null
  }

  async findById(input: { id: string }): Promise<DirectoryAccount | null> {
    const row = await this.transaction.client.account.findUnique({ where: { id: input.id } })
    return row ? toAccount(row) : null
  }

  async listByIds(input: { ids: string[] }): Promise<DirectoryAccount[]> {
    const rows = await this.transaction.client.account.findMany({ where: { id: { in: input.ids } } })
    return rows.map(toAccount)
  }
}
