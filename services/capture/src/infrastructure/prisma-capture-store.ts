import { Injectable } from '@nestjs/common'
import type { RecordEvent, RecordKind, RecordStatus } from '@veridt/events'
import { CaptureStore } from '../application/ports'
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

  async finish(id: string, status: FinalStatus, at: Date, event: RecordEvent): Promise<boolean> {
    return this.prisma.$transaction(async (tx) => {
      const { count } = await tx.captureRecord.updateMany({
        where: { id, status: 'in_progress' },
        data: { status, finishedAt: at },
      })
      if (!count) return false
      await tx.outbox.create({ data: { id: event.id, type: event.type, payload: event } })
      return true
    })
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
