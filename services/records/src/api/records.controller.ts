import { Controller, Get, Headers, Query } from '@nestjs/common'
import { ListRecords } from '../application/list-records'
import { readPageRequest } from '../application/page-request'
import { httpError, notImplemented } from './errors'
import { RequestAccess } from './request-access'

@Controller('records')
export class RecordsController {
  constructor(
    private readonly access: RequestAccess,
    private readonly listRecords: ListRecords,
  ) {}

  @Get()
  async list(
    @Headers('authorization') authorization?: string,
    @Headers('x-org-id') organizationId?: string,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
  ) {
    const context = await this.access.from(authorization, organizationId)
    const request = readPageRequest(page, pageSize)
    if (!request) throw httpError(400, 'invalid_input', 'Invalid page.')
    return this.listRecords.execute(context, request)
  }

  @Get(':id')
  async show(@Headers('authorization') authorization?: string, @Headers('x-org-id') organizationId?: string) {
    await this.access.from(authorization, organizationId)
    return notImplemented()
  }
}
