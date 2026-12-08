import { Body, Controller, Get, Headers, HttpCode, Param, Post } from '@nestjs/common'
import { z } from 'zod'
import { CancelRecord, type CancelResult } from '../application/cancel-record'
import { ConcludeRecord, type ConcludeResult } from '../application/conclude-record'
import type { FinishResult } from '../application/finish-record'
import { GetCapture } from '../application/get-capture'
import { StartScreenshot } from '../application/start-screenshot'
import { StartVideo, type StartResult } from '../application/start-video'
import { httpError } from './errors'
import { RequestAccess } from './request-access'

const newRecord = z.object({
  kind: z.enum(['screenshot', 'navigation_video']),
  title: z.string().trim().min(1).max(200),
  url: z.string().trim().url().max(2000),
})

const refusals: Record<Extract<StartResult, { refused: string }>['refused'], [number, string]> = {
  forbidden: [403, 'You cannot create records for this organization.'],
  blocked_address: [400, 'This address cannot be captured.'],
  no_browser: [503, 'No browser is available right now.'],
  insufficient_balance: [409, 'There are not enough credits.'],
  unavailable: [503, 'Credits could not be reserved right now.'],
}

@Controller('captures')
export class CapturesController {
  constructor(
    private readonly access: RequestAccess,
    private readonly startVideo: StartVideo,
    private readonly startScreenshot: StartScreenshot,
    private readonly getCapture: GetCapture,
    private readonly concludeRecord: ConcludeRecord,
    private readonly cancelRecord: CancelRecord,
  ) {}

  @Post()
  async start(
    @Body() body: unknown,
    @Headers('authorization') authorization?: string,
    @Headers('x-org-id') organizationId?: string,
  ) {
    const { accessToken, ...context } = await this.access.from(authorization, organizationId)
    const input = newRecord.safeParse(body)
    if (!input.success) throw httpError(400, 'invalid_request', 'Check the title and the address.')
    const { kind, title, url } = input.data
    const result =
      kind === 'screenshot'
        ? await this.startScreenshot.execute({ context, accessToken, title, url })
        : await this.startVideo.execute({ context, accessToken, title, url })
    if ('refused' in result) {
      const [status, message] = refusals[result.refused]
      throw httpError(status, result.refused, message)
    }
    return { id: result.record.id, status: result.record.status }
  }

  @Get(':id')
  async show(
    @Param('id') id: string,
    @Headers('authorization') authorization?: string,
    @Headers('x-org-id') organizationId?: string,
  ) {
    const context = await this.access.from(authorization, organizationId)
    const record = await this.getCapture.execute(context, id)
    if (!record) throw httpError(404, 'not_found', 'Record not found.')
    return {
      id: record.id,
      title: record.title,
      url: record.url,
      kind: record.kind,
      status: record.status,
      startedAt: record.startedAt.toISOString(),
      finishedAt: record.finishedAt ? record.finishedAt.toISOString() : null,
    }
  }

  @Post(':id/conclude')
  @HttpCode(204)
  async conclude(
    @Param('id') id: string,
    @Headers('authorization') authorization?: string,
    @Headers('x-org-id') organizationId?: string,
  ) {
    const context = await this.access.from(authorization, organizationId)
    ensureConcluded(await this.concludeRecord.execute(context, id))
  }

  @Post(':id/cancel')
  @HttpCode(204)
  async cancel(
    @Param('id') id: string,
    @Headers('authorization') authorization?: string,
    @Headers('x-org-id') organizationId?: string,
  ) {
    const context = await this.access.from(authorization, organizationId)
    ensureCancelled(await this.cancelRecord.execute(context, id))
  }
}

function ensureFinished(result: FinishResult | 'not_found'): void {
  if (result === 'not_found') throw httpError(404, 'not_found', 'Record not found.')
  if (result === 'not_in_progress') throw httpError(409, 'not_in_progress', 'This record is no longer in progress.')
}

function ensureConcluded(result: ConcludeResult): void {
  if (result === 'forbidden') throw httpError(403, 'forbidden', 'You cannot conclude records for this organization.')
  ensureFinished(result)
}

function ensureCancelled(result: CancelResult): void {
  if (result === 'forbidden') throw httpError(403, 'forbidden', 'You cannot cancel records for this organization.')
  ensureFinished(result)
}
