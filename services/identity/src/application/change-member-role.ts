import { Injectable } from '@nestjs/common'
import { leavesWithoutAdmin, ORGANIZATION_ROLES, type OrganizationRole } from '../domain/organization'
import { AccountDirectory } from './account-directory'
import { auditEvent } from './audit-event'
import { authorize } from './authorize'
import { MembershipRepository } from './membership-repository'
import { OrganizationRepository } from './organization-repository'
import type { OrganizationMemberView } from './organization-views'
import { OutboxRepository } from './outbox-repository'
import { attempt, orRefuse, refuse } from './refusal'
import { fail, type Result } from './result'
import { Transaction } from './transaction'

@Injectable()
export class ChangeMemberRole {
  constructor(
    private readonly organizations: OrganizationRepository,
    private readonly memberships: MembershipRepository,
    private readonly accounts: AccountDirectory,
    private readonly outbox: OutboxRepository,
    private readonly transaction: Transaction,
  ) {}

  async execute(input: {
    actorId: string
    accountId: string
    role: OrganizationRole
    now: Date
  }): Promise<Result<OrganizationMemberView>> {
    if (!ORGANIZATION_ROLES.includes(input.role)) return fail('invalid_input', 'Choose a valid role.', 400)
    const actor = authorize(await this.memberships.findByAccount({ accountId: input.actorId }), 'manage_members')
    if (!actor.ok) return actor
    const organizationId = actor.value.organizationId

    const changed = await attempt(() =>
      this.transaction.run(async () => {
        await this.organizations.lock({ id: organizationId })
        orRefuse(authorize(await this.memberships.find({ accountId: input.actorId, organizationId }), 'manage_members'))
        const target = await this.memberships.find({ accountId: input.accountId, organizationId })
        if (!target) refuse(fail('not_member', 'This account is not a member of the organization.', 404))
        const adminCount = await this.memberships.countAdmins({ organizationId })
        if (leavesWithoutAdmin({ targetRole: target.role, newRole: input.role, adminCount })) {
          refuse(fail('last_admin', 'The organization needs at least one admin.', 409))
        }
        if (target.role !== input.role) {
          await this.memberships.changeRole({ accountId: input.accountId, organizationId, role: input.role })
          await this.outbox.add(
            auditEvent({
              actorId: input.actorId,
              organizationId,
              action: 'member.role_changed',
              detail: { accountId: input.accountId, from: target.role, to: input.role },
              now: input.now,
            }),
          )
        }
        return target.joinedAt
      }),
    )
    if (!changed.ok) return changed
    const account = await this.accounts.findById({ id: input.accountId })
    if (!account) return fail('not_member', 'This account is not a member of the organization.', 404)
    return {
      ok: true,
      value: {
        id: account.id,
        fullName: account.fullName,
        email: account.email,
        role: input.role,
        joinedAt: changed.value.toISOString(),
      },
    }
  }
}
