import { Body, Controller, Delete, Get, Headers, HttpCode, Param, Patch } from '@nestjs/common'
import { AccessVerifier } from '../application/access-verifier'
import { ChangeMemberRole } from '../application/change-member-role'
import { ListMembers } from '../application/list-members'
import { RemoveMember } from '../application/remove-member'
import { actorFrom } from './access'
import { roleBody } from './organization-schemas'
import { send } from './send'

@Controller('organizations/me/members')
export class OrganizationMembersController {
  constructor(
    private readonly listMembers: ListMembers,
    private readonly changeMemberRole: ChangeMemberRole,
    private readonly removeMember: RemoveMember,
    private readonly verifier: AccessVerifier,
  ) {}

  @Get()
  async list(@Headers('authorization') authorization: string | undefined) {
    const actorId = await actorFrom(authorization, this.verifier)
    return send(await this.listMembers.execute({ actorId }))
  }

  @Patch(':accountId')
  async changeRole(
    @Headers('authorization') authorization: string | undefined,
    @Param('accountId') accountId: string,
    @Body() body: unknown,
  ) {
    const actorId = await actorFrom(authorization, this.verifier)
    const input = roleBody.parse(body)
    return send(await this.changeMemberRole.execute({ actorId, accountId, role: input.role, now: new Date() }))
  }

  @Delete(':accountId')
  @HttpCode(204)
  async remove(@Headers('authorization') authorization: string | undefined, @Param('accountId') accountId: string) {
    const actorId = await actorFrom(authorization, this.verifier)
    send(await this.removeMember.execute({ actorId, accountId, now: new Date() }))
  }
}
