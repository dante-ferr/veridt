import { Injectable } from '@nestjs/common'
import { auditEvent } from './audit-event'
import { authorize } from './authorize'
import { InviteRepository } from './invite-repository'
import { MembershipRepository } from './membership-repository'
import { OrganizationRepository } from './organization-repository'
import { OutboxRepository } from './outbox-repository'
import { attempt, orRefuse, refuse } from './refusal'
import { fail, type Result } from './result'
import { Transaction } from './transaction'

@Injectable()
export class CancelInvite {
  constructor(
    private readonly organizations: OrganizationRepository,
    private readonly memberships: MembershipRepository,
    private readonly invites: InviteRepository,
    private readonly outbox: OutboxRepository,
    private readonly transaction: Transaction,
  ) {}

  async execute(input: { actorId: string; inviteId: string; now: Date }): Promise<Result<void>> {
    const actor = authorize(await this.memberships.findByAccount({ accountId: input.actorId }), 'manage_members')
    if (!actor.ok) return actor
    const organizationId = actor.value.organizationId

    return attempt(() =>
      this.transaction.run(async () => {
        await this.organizations.lock({ id: organizationId })
        orRefuse(authorize(await this.memberships.find({ accountId: input.actorId, organizationId }), 'manage_members'))
        const cancelled = await this.invites.cancel({ id: input.inviteId, organizationId, now: input.now })
        if (!cancelled) refuse(fail('not_found', 'Invite not found.', 404))
        await this.outbox.add(
          auditEvent({
            actorId: input.actorId,
            organizationId,
            action: 'invite.cancelled',
            detail: { inviteId: input.inviteId },
            now: input.now,
          }),
        )
      }),
    )
  }
}
