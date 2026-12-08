import { Injectable } from '@nestjs/common'
import { remoteJwks, verifyAccessToken } from '@veridt/auth'
import { MembershipPort, MembershipUnavailable } from '../application/membership'
import { resolveContext, type RequestContext } from '../application/request-context'
import { Config } from '../infrastructure/config'
import { httpError } from './errors'

@Injectable()
export class RequestAccess {
  private jwks: ReturnType<typeof remoteJwks> | null = null

  constructor(
    private readonly config: Config,
    private readonly membership: MembershipPort,
  ) {}

  async from(authorization: string | undefined, organizationId: string | undefined): Promise<RequestContext & { accessToken: string }> {
    const [scheme, token] = authorization?.split(' ') ?? []
    if (scheme !== 'Bearer' || !token) throw unauthenticated()
    this.jwks ??= remoteJwks(this.config.jwksUrl)
    const access = await verifyAccessToken(token, this.jwks, this.config).catch(() => {
      throw unauthenticated()
    })
    const context = await resolveContext(this.membership, {
      accountId: access.sub,
      organizationId,
      accessToken: token,
    }).catch((error: unknown) => {
      if (error instanceof MembershipUnavailable) {
        throw httpError(503, 'unavailable', 'Organization membership could not be checked. Try again shortly.')
      }
      throw error
    })
    if (!context) throw httpError(403, 'not_member', 'You cannot act for this organization.')
    return { ...context, accessToken: token }
  }
}

function unauthenticated() {
  return httpError(401, 'unauthenticated', 'Sign in to continue.')
}
