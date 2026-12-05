import { Controller, Get, Headers } from '@nestjs/common'
import { notImplemented } from './errors'
import { RequestAccess } from './request-access'

@Controller('records')
export class RecordsController {
  constructor(private readonly access: RequestAccess) {}

  @Get()
  async list(@Headers('authorization') authorization?: string, @Headers('x-org-id') organizationId?: string) {
    return this.pending(authorization, organizationId)
  }

  @Get(':id')
  async show(@Headers('authorization') authorization?: string, @Headers('x-org-id') organizationId?: string) {
    return this.pending(authorization, organizationId)
  }

  private async pending(authorization?: string, organizationId?: string): Promise<never> {
    await this.access.from(authorization, organizationId)
    return notImplemented()
  }
}
