import { Injectable } from '@nestjs/common'
import { inviteExpiry } from '../domain/organization'
import { auditEvent } from './audit-event'
import { authorize } from './authorize'
import { InviteRepository } from './invite-repository'
import { inviteRequestedEvent } from './invite-requested-event'
import { InviteTokens } from './invite-tokens'
import { MembershipRepository } from './membership-repository'
import { OrganizationRepository } from './organization-repository'
import { inviteView, type OrganizationInviteView } from './organization-views'
import { OutboxRepository } from './outbox-repository'
import { attempt, orRefuse, refuse } from './refusal'
import { fail, type Result } from './result'
import { Transaction } from './transaction'

const inviteNotFound = () => fail('not_found', 'Invite not found.', 404)

@Injectable()
export class ResendInvite {
  constructor(
    private readonly organizations: OrganizationRepository,
    private readonly memberships: MembershipRepository,
    private readonly invites: InviteRepository,
    private readonly tokens: InviteTokens,
    private readonly outbox: OutboxRepository,
    private readonly transaction: Transaction,
  ) {}

  async execute(input: { actorId: string; inviteId: string; now: Date }): Promise<Result<OrganizationInviteView>> {
    const actor = authorize(await this.memberships.findByAccount({ accountId: input.actorId }), 'manage_members')
    if (!actor.ok) return actor
    const organizationId = actor.value.organizationId
    const organization = await this.organizations.find({ id: organizationId })
    if (!organization) return fail('not_member', 'You do not belong to an organization.', 404)

    const token = this.tokens.create()
    const expiresAt = inviteExpiry(input.now)
    return attempt(() =>
      this.transaction.run(async () => {
        await this.organizations.lock({ id: organizationId })
        orRefuse(authorize(await this.memberships.find({ accountId: input.actorId, organizationId }), 'manage_members'))
        const invite = await this.invites.findPending({ id: input.inviteId, organizationId })
        if (!invite) refuse(inviteNotFound())
        const renewed = await this.invites.renew({
          id: invite.id,
          organizationId,
          tokenHmac: this.tokens.hash({ token }),
          expiresAt,
        })
        if (!renewed) refuse(inviteNotFound())
        const event = inviteRequestedEvent({
          inviteId: invite.id,
          organizationName: organization.name,
          email: invite.email,
          role: invite.role,
          token,
          expiresAt,
          now: input.now,
        })
        if (!event) refuse(fail('invalid_email', 'Enter a valid email address.', 400))
        await this.outbox.add(event)
        await this.outbox.add(
          auditEvent({
            actorId: input.actorId,
            organizationId,
            action: 'invite.resent',
            detail: { inviteId: invite.id, role: invite.role },
            now: input.now,
          }),
        )
        return inviteView({ ...invite, expiresAt }, input.now)
      }),
    )
  }
}
