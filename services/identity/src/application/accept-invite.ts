import { Injectable } from '@nestjs/common'
import { auditEvent } from './audit-event'
import { InviteRepository } from './invite-repository'
import { MembershipRepository } from './membership-repository'
import { OrganizationRepository } from './organization-repository'
import type { InviteAcceptanceView } from './organization-views'
import { OutboxRepository } from './outbox-repository'
import { attempt, refuse } from './refusal'
import { ResolveInvite } from './resolve-invite'
import { fail, type Result } from './result'
import { Transaction } from './transaction'

const alreadyInOrganization = () =>
  fail('already_in_organization', 'This account already belongs to an organization.', 409)
const inviteExpired = () => fail('invite_expired', 'This invite has expired or is no longer valid.', 404)

@Injectable()
export class AcceptInvite {
  constructor(
    private readonly resolveInvite: ResolveInvite,
    private readonly organizations: OrganizationRepository,
    private readonly memberships: MembershipRepository,
    private readonly invites: InviteRepository,
    private readonly outbox: OutboxRepository,
    private readonly transaction: Transaction,
  ) {}

  async execute(input: { accountId: string; token: string; now: Date }): Promise<Result<InviteAcceptanceView>> {
    const resolved = await this.resolveInvite.execute(input)
    if (!resolved.ok) return resolved
    const { invite, organizationName } = resolved.value
    if (await this.memberships.findByAccount({ accountId: input.accountId })) return alreadyInOrganization()

    const accepted = await attempt(() =>
      this.transaction.run(async () => {
        if (!(await this.organizations.lock({ id: invite.organizationId }))) refuse(inviteExpired())
        const added = await this.memberships.add({
          accountId: input.accountId,
          organizationId: invite.organizationId,
          role: invite.role,
          createdAt: input.now,
        })
        if (!added) refuse(alreadyInOrganization())
        if (!(await this.invites.markAccepted({ id: invite.id, now: input.now }))) refuse(inviteExpired())
        await this.outbox.add(
          auditEvent({
            actorId: input.accountId,
            organizationId: invite.organizationId,
            action: 'invite.accepted',
            detail: { inviteId: invite.id, role: invite.role },
            now: input.now,
          }),
        )
      }),
    )
    if (!accepted.ok) return accepted
    return {
      ok: true,
      value: { organizationId: invite.organizationId, organizationName, role: invite.role },
    }
  }
}
