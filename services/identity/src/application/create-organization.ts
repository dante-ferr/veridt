import { randomUUID } from 'node:crypto'
import { Injectable } from '@nestjs/common'
import { isAcceptableOrganizationName } from '../domain/organization'
import { auditEvent } from './audit-event'
import { MembershipRepository } from './membership-repository'
import { OrganizationRepository } from './organization-repository'
import type { MyOrganizationView } from './organization-views'
import { OutboxRepository } from './outbox-repository'
import { attempt, refuse } from './refusal'
import { fail, type Result } from './result'
import { Transaction } from './transaction'

const alreadyInOrganization = () =>
  fail('already_in_organization', 'This account already belongs to an organization.', 409)

@Injectable()
export class CreateOrganization {
  constructor(
    private readonly organizations: OrganizationRepository,
    private readonly memberships: MembershipRepository,
    private readonly outbox: OutboxRepository,
    private readonly transaction: Transaction,
  ) {}

  async execute(input: { actorId: string; name: string; now: Date }): Promise<Result<MyOrganizationView>> {
    const name = input.name.trim()
    if (!isAcceptableOrganizationName(name)) {
      return fail('invalid_input', 'The organization name must have 3 to 120 characters.', 400)
    }
    if (await this.memberships.findByAccount({ accountId: input.actorId })) return alreadyInOrganization()

    const id = randomUUID()
    const created = await attempt(() =>
      this.transaction.run(async () => {
        await this.organizations.create({ id, name, createdBy: input.actorId, createdAt: input.now })
        const added = await this.memberships.add({
          accountId: input.actorId,
          organizationId: id,
          role: 'admin',
          createdAt: input.now,
        })
        if (!added) refuse(alreadyInOrganization())
        await this.outbox.add(
          auditEvent({
            actorId: input.actorId,
            organizationId: id,
            action: 'organization.created',
            detail: {},
            now: input.now,
          }),
        )
      }),
    )
    if (!created.ok) return created
    return { ok: true, value: { id, name, role: 'admin' } }
  }
}
