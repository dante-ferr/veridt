import { Injectable } from '@nestjs/common'
import { leavesWithoutAdmin } from '../domain/organization'
import { auditEvent } from './audit-event'
import { authorize } from './authorize'
import { MembershipRepository } from './membership-repository'
import { OrganizationRepository } from './organization-repository'
import { OutboxRepository } from './outbox-repository'
import { attempt, orRefuse, refuse } from './refusal'
import { fail, type Result } from './result'
import { Transaction } from './transaction'

@Injectable()
export class RemoveMember {
  constructor(
    private readonly organizations: OrganizationRepository,
    private readonly memberships: MembershipRepository,
    private readonly outbox: OutboxRepository,
    private readonly transaction: Transaction,
  ) {}

  // An admin removes anyone; any member may remove themselves (leave).
  async execute(input: { actorId: string; accountId: string; now: Date }): Promise<Result<void>> {
    const leaving = input.actorId === input.accountId
    const actor = await this.memberships.findByAccount({ accountId: input.actorId })
    if (!actor) return fail('not_member', 'You do not belong to an organization.', 404)
    const organizationId = actor.organizationId

    return attempt(() =>
      this.transaction.run(async () => {
        await this.organizations.lock({ id: organizationId })
        const current = await this.memberships.find({ accountId: input.actorId, organizationId })
        if (leaving && !current) refuse(fail('not_member', 'You do not belong to an organization.', 404))
        if (!leaving) orRefuse(authorize(current, 'manage_members'))
        const target = await this.memberships.find({ accountId: input.accountId, organizationId })
        if (!target) refuse(fail('not_member', 'This account is not a member of the organization.', 404))
        const adminCount = await this.memberships.countAdmins({ organizationId })
        if (leavesWithoutAdmin({ targetRole: target.role, newRole: null, adminCount })) {
          refuse(fail('last_admin', 'The organization needs at least one admin.', 409))
        }
        await this.memberships.remove({ accountId: input.accountId, organizationId })
        await this.outbox.add(
          auditEvent({
            actorId: input.actorId,
            organizationId,
            action: leaving ? 'member.left' : 'member.removed',
            detail: { accountId: input.accountId, role: target.role },
            now: input.now,
          }),
        )
      }),
    )
  }
}
