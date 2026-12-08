import { describe, expect, it } from 'vitest'
import { seedPackages, type Billing, type PackageOffer } from '../domain/catalog'
import type { WalletOwner } from '../domain/reservation'
import { AccountDirectory, AccountDirectoryUnavailable } from './account-directory'
import { GetCreditBalance } from './get-credit-balance'
import { CreditStore, type StoredOrder } from './credit-store'
import { LedgerRepository } from './ledger-repository'
import { MembershipDirectory, type OrganizationRole } from './membership-directory'
import { RecordCreditOrder } from './record-credit-order'
import { ResolveWalletOwner } from './resolve-wallet-owner'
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

class FakeAccountDirectory extends AccountDirectory {
  calls = 0
  down = false

  async fullNameOf(): Promise<string> {
    this.calls += 1
    if (this.down) throw new AccountDirectoryUnavailable()
    return 'Ana Ribeiro Souza'
  }
}

class FakeMembershipDirectory extends MembershipDirectory {
  calls = 0
  role: OrganizationRole | null = 'admin'

  async roleOf(): Promise<OrganizationRole | null> {
    this.calls += 1
    return this.role
  }
}

const accountId = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
const organizationId = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'
const now = new Date('2026-11-16T12:00:00.000Z')

function setup() {
  const store = new MemoryCreditStore()
  const wallets = new MemoryWalletRepository()
  const ledger = new MemoryLedgerRepository()
  const accounts = new FakeAccountDirectory()
  const memberships = new FakeMembershipDirectory()
  return {
    store,
    wallets,
    ledger,
    accounts,
    memberships,
    record: new RecordCreditOrder(store, wallets, ledger, new ImmediateTransaction(), accounts),
    balance: new GetCreditBalance(wallets),
    resolveOwner: new ResolveWalletOwner(memberships),
  }
}

describe('credit purchase balance', () => {
  it('credits the personal wallet without asking identity for anything', async () => {
    const { record, balance, ledger, store, accounts, memberships, resolveOwner } = setup()
    const offer = seedPackages[0]
    const resolution = await resolveOwner.execute({ accountId, organizationId: null, accessToken: 'token' })
    if (resolution.outcome !== 'resolved') throw new Error('expected a resolved owner')
    const owner = resolution.owner

    expect(await balance.execute({ owner })).toEqual({ available: 0 })
    accounts.down = true
    const created = await record.execute({ owner, buyerId: accountId, packageId: offer.id, billing }, now)

    expect(created.ok).toBe(true)
    expect(await balance.execute({ owner })).toEqual({ available: offer.creditCount })
    expect(ledger.entries).toHaveLength(1)
    expect(ledger.entries[0]).toMatchObject({
      kind: 'purchase',
      amount: offer.creditCount,
      ownerType: 'account',
      ownerId: accountId,
      actorId: accountId,
    })
    expect(store.orders[0].buyerName).toBeNull()
    expect(accounts.calls).toBe(0)
    expect(memberships.calls).toBe(0)
  })

  it('credits only the organization wallet and records the buyer name', async () => {
    const { record, balance, ledger, store, wallets, resolveOwner } = setup()
    const offer = seedPackages[0]
    const resolution = await resolveOwner.execute({ accountId, organizationId, accessToken: 'token' })
    if (resolution.outcome !== 'resolved') throw new Error('expected a resolved owner')

    const created = await record.execute(
      { owner: resolution.owner, buyerId: accountId, packageId: offer.id, billing },
      now,
    )

    expect(created.ok && created.value.buyerName).toBe('Ana Ribeiro Souza')
    expect(await balance.execute({ owner: { ownerType: 'organization', ownerId: organizationId } })).toEqual({
      available: offer.creditCount,
    })
    expect(await balance.execute({ owner: { ownerType: 'account', ownerId: accountId } })).toEqual({ available: 0 })
    expect(wallets.balances.size).toBe(1)
    expect(store.orders[0]).toMatchObject({ ownerType: 'organization', ownerId: organizationId, buyerId: accountId })
    expect(ledger.entries[0]).toMatchObject({ ownerType: 'organization', ownerId: organizationId, actorId: accountId })
  })

  it('records nothing when the buyer name cannot be fetched for an organization purchase', async () => {
    const { record, store, ledger, wallets, accounts } = setup()
    accounts.down = true

    const result = await record.execute(
      {
        owner: { ownerType: 'organization', ownerId: organizationId },
        buyerId: accountId,
        packageId: seedPackages[0].id,
        billing,
      },
      now,
    )

    expect(result).toMatchObject({ ok: false, error: 'unavailable', status: 503 })
    expect(store.orders).toHaveLength(0)
    expect(ledger.entries).toHaveLength(0)
    expect(wallets.balances.size).toBe(0)
  })

  it('leaves a consultant without an owner to buy for', async () => {
    const { store, wallets, memberships, resolveOwner } = setup()
    memberships.role = 'consultant'

    const resolution = await resolveOwner.execute({ accountId, organizationId, accessToken: 'token' })

    expect(resolution).toEqual({ outcome: 'refused', reason: 'forbidden' })
    expect(store.orders).toHaveLength(0)
    expect(wallets.balances.size).toBe(0)
  })
})
