import { Injectable } from '@nestjs/common'
import type { InvitePreviewView } from './organization-views'
import { ResolveInvite } from './resolve-invite'
import { ok, type Result } from './result'

@Injectable()
export class PreviewInvite {
  constructor(private readonly resolveInvite: ResolveInvite) {}

  async execute(input: { accountId: string; token: string; now: Date }): Promise<Result<InvitePreviewView>> {
    const resolved = await this.resolveInvite.execute(input)
    if (!resolved.ok) return resolved
    const { invite, organizationName } = resolved.value
    return ok({ organizationName, role: invite.role, expiresAt: invite.expiresAt.toISOString() })
  }
}
