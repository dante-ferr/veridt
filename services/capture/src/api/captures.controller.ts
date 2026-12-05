import { Controller, Get, Headers, Post } from '@nestjs/common'
import { notImplemented } from './errors'
import { RequestAccess } from './request-access'

@Controller('captures')
export class CapturesController {
  constructor(private readonly access: RequestAccess) {}

  @Post()
  async start(@Headers('authorization') authorization?: string, @Headers('x-org-id') organizationId?: string) {
    return this.pending(authorization, organizationId)
  }

  @Get(':id')
  async show(@Headers('authorization') authorization?: string, @Headers('x-org-id') organizationId?: string) {
    return this.pending(authorization, organizationId)
  }

  @Post(':id/conclude')
  async conclude(@Headers('authorization') authorization?: string, @Headers('x-org-id') organizationId?: string) {
    return this.pending(authorization, organizationId)
  }

  @Post(':id/cancel')
  async cancel(@Headers('authorization') authorization?: string, @Headers('x-org-id') organizationId?: string) {
    return this.pending(authorization, organizationId)
  }

  private async pending(authorization?: string, organizationId?: string): Promise<never> {
    await this.access.from(authorization, organizationId)
    return notImplemented()
  }
}
