import { Injectable } from '@nestjs/common'
import type { RecordEvent, RecordKind, RecordStatus } from '@veridt/events'
import { CaptureStore, type StaleCutoffs } from '../application/ports'
import type { CaptureRecord } from '../domain/record'
import type { FinalStatus } from '../domain/record-events'
import { PrismaService } from './prisma.service'

@Injectable()
export class PrismaCaptureStore extends CaptureStore {
  constructor(private readonly prisma: PrismaService) {
    super()
  }

  async create(record: CaptureRecord, event: RecordEvent): Promise<void> {
    await this.prisma.$transaction([
      this.prisma.captureRecord.create({ data: record }),
      this.prisma.outbox.create({ data: { id: event.id, type: event.type, payload: event } }),
    ])
  }

  async find(id: string): Promise<CaptureRecord | null> {
    const row = await this.prisma.captureRecord.findUnique({ where: { id } })
    return row && toRecord(row)
  }

  async beginScreenshot(id: string): Promise<boolean> {
    const { count } = await this.prisma.captureRecord.updateMany({
      where: { id, kind: 'screenshot', status: 'queued' },
      data: { status: 'in_progress' },
    })
    return count === 1
  }

  async finish(id: string, status: FinalStatus, at: Date, event: RecordEvent): Promise<boolean> {
    const allowedFrom: RecordStatus[] = status === 'completed' ? ['in_progress'] : ['queued', 'in_progress']
    return this.prisma.$transaction(async (tx) => {
      const { count } = await tx.captureRecord.updateMany({
        where: { id, status: { in: allowedFrom } },
        data: { status, finishedAt: at },
      })
      if (!count) return false
      await tx.outbox.create({ data: { id: event.id, type: event.type, payload: event } })
      return true
    })
  }

  async staleBefore(cutoffs: StaleCutoffs): Promise<CaptureRecord[]> {
    const rows = await this.prisma.captureRecord.findMany({
      where: {
        OR: [
          { kind: 'screenshot', status: 'queued', startedAt: { lt: cutoffs.queuedBefore } },
          { kind: 'screenshot', status: 'in_progress', startedAt: { lt: cutoffs.screenshotInProgressBefore } },
          { kind: 'navigation_video', status: 'in_progress', startedAt: { lt: cutoffs.videoInProgressBefore } },
        ],
      },
      take: 100,
    })
    return rows.map(toRecord)
  }

  async videosStartedBefore(limit: Date): Promise<CaptureRecord[]> {
    const rows = await this.prisma.captureRecord.findMany({
      where: { kind: 'navigation_video', status: 'in_progress', startedAt: { lt: limit } },
      take: 50,
    })
    return rows.map(toRecord)
  }
}

function toRecord<T extends { kind: string; status: string }>(row: T) {
  return { ...row, kind: row.kind as RecordKind, status: row.status as RecordStatus } as T & CaptureRecord
}
