import { Controller, Get, Headers, Param, Query } from '@nestjs/common'
import { ListRecords } from '../application/list-records'
import { readPageRequest } from '../application/page-request'
import { ShowRecord } from '../application/show-record'
import { httpError } from './errors'
import { RequestAccess } from './request-access'

@Controller('records')
export class RecordsController {
  constructor(
    private readonly access: RequestAccess,
    private readonly listRecords: ListRecords,
    private readonly showRecord: ShowRecord,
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
  async show(
    @Param('id') id: string,
    @Headers('authorization') authorization?: string,
    @Headers('x-org-id') organizationId?: string,
  ) {
    const context = await this.access.from(authorization, organizationId)
    const record = await this.showRecord.execute(context, id)
    if (!record) throw httpError(404, 'not_found', 'Record not found.')
    return record
  }
}
