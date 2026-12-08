import { Controller, Get, Headers, HttpException, Param } from '@nestjs/common'
import { AccessVerifier } from '../application/access-verifier'
import { FindMemberRole } from '../application/find-member-role'
import { Config } from '../infrastructure/config'
import { actorFrom, sameSecret, unauthenticated } from './access'

// Served outside the public v1 prefix (see main.ts) and never routed by the gateway.
@Controller('internal/v1/organizations')
export class InternalMembershipsController {
  constructor(
    private readonly findMemberRole: FindMemberRole,
    private readonly verifier: AccessVerifier,
    private readonly config: Config,
  ) {}

  @Get(':organizationId/members/:accountId')
  async role(
    @Headers('x-service-token') serviceToken: string | undefined,
    @Headers('authorization') authorization: string | undefined,
    @Param('organizationId') organizationId: string,
    @Param('accountId') accountId: string,
  ) {
    if (!sameSecret(serviceToken, this.config.serviceToken)) throw unauthenticated()
    await actorFrom(authorization, this.verifier)
    const role = await this.findMemberRole.execute({ organizationId, accountId })
    if (!role) throw new HttpException({ error: 'not_member', message: 'Not a member of this organization.' }, 404)
    return { role }
  }
}
