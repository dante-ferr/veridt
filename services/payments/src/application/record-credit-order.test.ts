import { describe, expect, it } from 'vitest'
import { seedPackages, type Billing, type PackageOffer } from '../domain/catalog'
import type { WalletOwner } from '../domain/reservation'
import { GetCreditBalance } from './get-credit-balance'
import { CreditStore, type StoredOrder } from './credit-store'
import { LedgerRepository } from './ledger-repository'
import { RecordCreditOrder } from './record-credit-order'
import { Transaction } from './transaction'
import { WalletRepository } from './wallet-repository'

const billing: Billing = {
  fullName: 'Ana Ribeiro',
  email: 'ana@example.com',
  phone: '11987654321',
  cpf: '39053344705',
  postalCode: '01310100',
  street: 'Avenida Paulista',
  number: '1000',
  complement: '',
  district: 'Bela Vista',
  city: 'São Paulo',
  state: 'SP',
}

class MemoryCreditStore extends CreditStore {
  orders: StoredOrder[] = []

  async listActivePackages(): Promise<PackageOffer[]> {
    return seedPackages.filter((offer) => offer.active)
  }

  async findActivePackage(id: string): Promise<PackageOffer | null> {
    return seedPackages.find((offer) => offer.id === id && offer.active) ?? null
  }

  async saveOrder(order: StoredOrder): Promise<void> {
    this.orders.push(order)
  }

  async listOrders(owner: WalletOwner): Promise<StoredOrder[]> {
    return this.orders.filter((order) => order.ownerType === owner.ownerType && order.ownerId === owner.ownerId)
  }

  async findOrder(input: WalletOwner & { id: string }): Promise<StoredOrder | null> {
    return (await this.listOrders(input)).find((order) => order.id === input.id) ?? null
  }
}

class MemoryWalletRepository extends WalletRepository {
  balances = new Map<string, number>()

  async balanceOf(input: WalletOwner): Promise<number> {
    return this.balances.get(`${input.ownerType}:${input.ownerId}`) ?? 0
  }

  async credit(input: WalletOwner & { amount: number }): Promise<void> {
    this.balances.set(`${input.ownerType}:${input.ownerId}`, (await this.balanceOf(input)) + input.amount)
  }

  async debitIfAvailable(input: WalletOwner & { amount: number }): Promise<boolean> {
    const current = await this.balanceOf(input)
    if (current < input.amount) return false
    this.balances.set(`${input.ownerType}:${input.ownerId}`, current - input.amount)
    return true
  }
}

class MemoryLedgerRepository extends LedgerRepository {
  entries: Array<Parameters<LedgerRepository['append']>[0]> = []

  async append(input: Parameters<LedgerRepository['append']>[0]): Promise<void> {
    this.entries.push(input)
  }
}

class ImmediateTransaction extends Transaction {
  run<T>(work: () => Promise<T>): Promise<T> {
    return work()
  }
}

describe('credit purchase balance', () => {
  it('credits the package amount and writes a purchase ledger entry when billing is recorded', async () => {
    const store = new MemoryCreditStore()
    const wallets = new MemoryWalletRepository()
    const ledger = new MemoryLedgerRepository()
    const record = new RecordCreditOrder(store, wallets, ledger, new ImmediateTransaction())
    const balance = new GetCreditBalance(wallets)
    const accountId = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
    const offer = seedPackages[0]

    expect(await balance.execute({ accountId })).toEqual({ available: 0 })

    const created = await record.execute(
      { accountId, packageId: offer.id, billing },
      new Date('2026-11-16T12:00:00.000Z'),
    )
    expect(created.ok).toBe(true)
    expect(await balance.execute({ accountId })).toEqual({ available: offer.creditCount })
    expect(ledger.entries).toHaveLength(1)
    expect(ledger.entries[0]).toMatchObject({
      kind: 'purchase',
      amount: offer.creditCount,
      ownerType: 'account',
      ownerId: accountId,
      actorId: accountId,
    })
  })
})
