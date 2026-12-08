import { Body, Controller, Get, Headers, HttpCode, Post, Query } from '@nestjs/common'
import { AccessVerifier } from '../application/access-verifier'
import { AcceptInvite } from '../application/accept-invite'
import { PreviewInvite } from '../application/preview-invite'
import { actorFrom } from './access'
import { acceptBody, previewQuery } from './organization-schemas'
import { send } from './send'

@Controller('invites')
export class InvitesController {
  constructor(
    private readonly previewInvite: PreviewInvite,
    private readonly acceptInvite: AcceptInvite,
    private readonly verifier: AccessVerifier,
  ) {}

  @Get('preview')
  async preview(@Headers('authorization') authorization: string | undefined, @Query() query: unknown) {
    const accountId = await actorFrom(authorization, this.verifier)
    const input = previewQuery.parse(query)
    return send(await this.previewInvite.execute({ accountId, token: input.token, now: new Date() }))
  }

  @Post('accept')
  @HttpCode(200)
  async accept(@Headers('authorization') authorization: string | undefined, @Body() body: unknown) {
    const accountId = await actorFrom(authorization, this.verifier)
    const input = acceptBody.parse(body)
    return send(await this.acceptInvite.execute({ accountId, token: input.token, now: new Date() }))
  }
}
