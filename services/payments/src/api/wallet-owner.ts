import { HttpException } from '@nestjs/common'
import type { ResolveWalletOwner, WalletOwnerRefusal } from '../application/resolve-wallet-owner'
import type { WalletOwner } from '../domain/reservation'
import { bearerToken } from './access'

const refusalResponses: Record<WalletOwnerRefusal, { status: number; message: string }> = {
  not_member: { status: 403, message: 'You are not a member of this organization.' },
  forbidden: { status: 403, message: 'Your role does not allow using the organization credits.' },
  unavailable: { status: 503, message: 'Organization membership could not be checked right now. Try again.' },
}

const organizationIdPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export async function walletOwnerFrom(
  resolveOwner: ResolveWalletOwner,
  request: { accountId: string; authorization: string | undefined; organizationId: string | undefined },
): Promise<WalletOwner> {
  const organizationId = request.organizationId?.trim() || null
  if (organizationId && !organizationIdPattern.test(organizationId)) throw refusal('not_member')
  const resolution = await resolveOwner.execute({
    accountId: request.accountId,
    organizationId,
    accessToken: bearerToken(request.authorization) ?? '',
  })
  if (resolution.outcome === 'refused') throw refusal(resolution.reason)
  return resolution.owner
}

function refusal(reason: WalletOwnerRefusal): HttpException {
  const { status, message } = refusalResponses[reason]
  return new HttpException({ error: reason, message }, status)
}
