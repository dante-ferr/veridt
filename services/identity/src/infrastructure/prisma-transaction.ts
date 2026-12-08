import { AsyncLocalStorage } from 'node:async_hooks'
import { Injectable } from '@nestjs/common'
import type { Prisma } from '../../generated/client'
import { Transaction } from '../application/transaction'
import { PrismaService } from './prisma.service'

@Injectable()
export class PrismaTransaction extends Transaction {
  private readonly current = new AsyncLocalStorage<Prisma.TransactionClient>()

  constructor(private readonly prisma: PrismaService) {
    super()
  }

  get client(): Prisma.TransactionClient {
    return this.current.getStore() ?? this.prisma
  }

  run<T>(work: () => Promise<T>): Promise<T> {
    if (this.current.getStore()) return work()
    return this.prisma.$transaction((tx) => this.current.run(tx, work))
  }
}
