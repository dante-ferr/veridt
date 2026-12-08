import { Body, Controller, Delete, Get, Headers, HttpCode, Param, Post } from '@nestjs/common'
import { AccessVerifier } from '../application/access-verifier'
import { CancelInvite } from '../application/cancel-invite'
import { CreateInvite } from '../application/create-invite'
import { ListInvites } from '../application/list-invites'
import { ResendInvite } from '../application/resend-invite'
import { actorFrom } from './access'
import { inviteBody } from './organization-schemas'
import { send } from './send'

@Controller('organizations/me/invites')
export class OrganizationInvitesController {
  constructor(
    private readonly listInvites: ListInvites,
    private readonly createInvite: CreateInvite,
    private readonly resendInvite: ResendInvite,
    private readonly cancelInvite: CancelInvite,
    private readonly verifier: AccessVerifier,
  ) {}

  @Get()
  async list(@Headers('authorization') authorization: string | undefined) {
    const actorId = await actorFrom(authorization, this.verifier)
    return send(await this.listInvites.execute({ actorId, now: new Date() }))
  }

  @Post()
  @HttpCode(201)
  async create(@Headers('authorization') authorization: string | undefined, @Body() body: unknown) {
    const actorId = await actorFrom(authorization, this.verifier)
    const input = inviteBody.parse(body)
    return send(await this.createInvite.execute({ actorId, email: input.email, role: input.role, now: new Date() }))
  }

  @Post(':id/resend')
  @HttpCode(200)
  async resend(@Headers('authorization') authorization: string | undefined, @Param('id') inviteId: string) {
    const actorId = await actorFrom(authorization, this.verifier)
    return send(await this.resendInvite.execute({ actorId, inviteId, now: new Date() }))
  }

  @Delete(':id')
  @HttpCode(204)
  async cancel(@Headers('authorization') authorization: string | undefined, @Param('id') inviteId: string) {
    const actorId = await actorFrom(authorization, this.verifier)
    send(await this.cancelInvite.execute({ actorId, inviteId, now: new Date() }))
  }
}
