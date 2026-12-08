import { Body, Controller, Get, Headers, HttpCode, Post } from '@nestjs/common'
import { AccessVerifier } from '../application/access-verifier'
import { CreateOrganization } from '../application/create-organization'
import { GetMyOrganization } from '../application/get-my-organization'
import { actorFrom } from './access'
import { organizationBody } from './organization-schemas'
import { send } from './send'

@Controller('organizations')
export class OrganizationsController {
  constructor(
    private readonly createOrganization: CreateOrganization,
    private readonly getMyOrganization: GetMyOrganization,
    private readonly verifier: AccessVerifier,
  ) {}

  @Post()
  @HttpCode(201)
  async create(@Headers('authorization') authorization: string | undefined, @Body() body: unknown) {
    const actorId = await actorFrom(authorization, this.verifier)
    const input = organizationBody.parse(body)
    return send(await this.createOrganization.execute({ actorId, name: input.name, now: new Date() }))
  }

  @Get('me')
  async mine(@Headers('authorization') authorization: string | undefined) {
    const actorId = await actorFrom(authorization, this.verifier)
    return send(await this.getMyOrganization.execute({ actorId }))
  }
}
