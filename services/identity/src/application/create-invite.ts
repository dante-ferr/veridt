import { randomUUID } from 'node:crypto'
import { Injectable } from '@nestjs/common'
import { inviteExpiry, ORGANIZATION_ROLES, type OrganizationRole } from '../domain/organization'
import { isAcceptableEmail } from '../domain/registration'
import { AccountDirectory } from './account-directory'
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

const alreadyMember = () =>
  fail('already_in_organization', 'This account is already a member of the organization.', 409)

@Injectable()
export class CreateInvite {
  constructor(
    private readonly organizations: OrganizationRepository,
    private readonly memberships: MembershipRepository,
    private readonly invites: InviteRepository,
    private readonly accounts: AccountDirectory,
    private readonly tokens: InviteTokens,
    private readonly outbox: OutboxRepository,
    private readonly transaction: Transaction,
  ) {}

  async execute(input: {
    actorId: string
    email: string
    role: OrganizationRole
    now: Date
  }): Promise<Result<OrganizationInviteView>> {
    const email = input.email.trim().toLowerCase()
    if (!isAcceptableEmail(email)) return fail('invalid_email', 'Enter a valid email address.', 400)
    if (!ORGANIZATION_ROLES.includes(input.role)) return fail('invalid_input', 'Choose a valid role.', 400)
    const actor = authorize(await this.memberships.findByAccount({ accountId: input.actorId }), 'manage_members')
    if (!actor.ok) return actor
    const organizationId = actor.value.organizationId
    const invitee = await this.accounts.findByEmail({ email })
    if (!invitee) return fail('account_not_found', 'There is no account registered with this email.', 404)
    const organization = await this.organizations.find({ id: organizationId })
    if (!organization) return fail('not_member', 'You do not belong to an organization.', 404)

    const id = randomUUID()
    const token = this.tokens.create()
    const expiresAt = inviteExpiry(input.now)
    const event = inviteRequestedEvent({
      inviteId: id,
      organizationName: organization.name,
      email,
      role: input.role,
      token,
      expiresAt,
      now: input.now,
    })
    if (!event) return fail('invalid_email', 'Enter a valid email address.', 400)

    const created = await attempt(() =>
      this.transaction.run(async () => {
        await this.organizations.lock({ id: organizationId })
        orRefuse(authorize(await this.memberships.find({ accountId: input.actorId, organizationId }), 'manage_members'))
        if (await this.memberships.find({ accountId: invitee.id, organizationId })) refuse(alreadyMember())
        await this.invites.cancelPending({ organizationId, email, now: input.now })
        await this.invites.create({
          id,
          organizationId,
          email,
          role: input.role,
          tokenHmac: this.tokens.hash({ token }),
          expiresAt,
          invitedBy: input.actorId,
          createdAt: input.now,
        })
        await this.outbox.add(event)
        await this.outbox.add(
          auditEvent({
            actorId: input.actorId,
            organizationId,
            action: 'invite.created',
            detail: { inviteId: id, role: input.role },
            now: input.now,
          }),
        )
      }),
    )
    if (!created.ok) return created
    return { ok: true, value: inviteView({ id, email, role: input.role, expiresAt }, input.now) }
  }
}
