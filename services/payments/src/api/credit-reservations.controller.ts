import { Body, Controller, Headers, HttpException, Post, Res } from '@nestjs/common'
import { remoteJwks } from '@veridt/auth'
import { z } from 'zod'
import { ReserveCredit } from '../application/reserve-credit'
import { Config } from '../infrastructure/config'
import { accessFrom, sameSecret } from './access'

const reservationBody = z.object({
  recordId: z.string().uuid(),
  kind: z.enum(['screenshot', 'navigation_video']),
})

@Controller('internal/v1/credit-reservations')
export class CreditReservationsController {
  private jwks: ReturnType<typeof remoteJwks> | null = null

  constructor(
    private readonly reserveCredit: ReserveCredit,
    private readonly config: Config,
  ) {}

  @Post()
  async reserve(
    @Headers('x-service-token') serviceToken: string | undefined,
    @Headers('authorization') authorization: string | undefined,
    @Headers('x-org-id') organizationId: string | undefined,
    @Body() body: unknown,
    @Res({ passthrough: true }) response: { status: (code: number) => unknown },
  ) {
    if (!sameSecret(serviceToken, this.config.serviceToken)) {
      throw new HttpException({ error: 'unauthenticated', message: 'Sign in to continue.' }, 401)
    }
    this.jwks ??= remoteJwks(this.config.jwksUrl)
    const access = await accessFrom(authorization, this.jwks, this.config)
    if (organizationId) {
      throw new HttpException(
        { error: 'forbidden', message: 'Organization credit wallets are not available yet.' },
        403,
      )
    }
    const input = reservationBody.parse(body)
    const result = await this.reserveCredit.execute({
      recordId: input.recordId,
      kind: input.kind,
      ownerType: 'account',
      ownerId: access.sub,
      actorId: access.sub,
    })
    if (result.outcome === 'insufficient_balance') {
      throw new HttpException({ error: 'insufficient_balance', message: 'Not enough credits to start this record.' }, 409)
    }
    if (result.outcome === 'existing') {
      response.status(200)
      return { recordId: input.recordId, status: result.status }
    }
    response.status(201)
    return { recordId: input.recordId, status: 'reserved' }
  }
}
