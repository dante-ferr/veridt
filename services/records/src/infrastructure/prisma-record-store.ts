import { Injectable } from '@nestjs/common'
import type { RecordKind, RecordStatus } from '@veridt/events'
import { RecordStore, type PageRequest, type RecordOwner } from '../application/record-store'
import type { AuditEntry } from '../domain/audit-entry'
import type { RecordChange, RecordSummary } from '../domain/record-change'
import type { RecordView } from '../../generated/client'
import { PrismaService } from './prisma.service'

const unfinished: RecordStatus[] = ['queued', 'in_progress']

@Injectable()
export class PrismaRecordStore extends RecordStore {
  constructor(private readonly prisma: PrismaService) {
    super()
  }

  async apply(eventId: string, change: RecordChange): Promise<'applied' | 'duplicate' | 'missing'> {
    return this.prisma.$transaction(async (tx) => {
      if (await tx.processedEvent.findUnique({ where: { id: eventId } })) return 'duplicate'
      if (change.type === 'create') {
        await tx.recordView.upsert({ where: { id: change.record.id }, create: change.record, update: {} })
      } else {
        if (!(await tx.recordView.findUnique({ where: { id: change.recordId } }))) return 'missing'
        // A final state never changes.
        await tx.recordView.updateMany({
          where: { id: change.recordId, status: { in: unfinished } },
          data: { status: change.status, finishedAt: change.finishedAt, manifestHash: change.manifestHash },
        })
      }
      await tx.processedEvent.create({ data: { id: eventId, processedAt: new Date() } })
      return 'applied'
    })
  }

  async appendAudit(entry: AuditEntry): Promise<void> {
    await this.prisma.auditEntry.createMany({ data: [entry], skipDuplicates: true })
  }

  async find(owner: RecordOwner, id: string): Promise<RecordSummary | null> {
    const row = await this.prisma.recordView.findFirst({ where: { ...ownedBy(owner), id } })
    return row && toSummary(row)
  }

  async list(owner: RecordOwner, { page, pageSize }: PageRequest): Promise<{ items: RecordSummary[]; total: number }> {
    const where = ownedBy(owner)
    const [rows, total] = await this.prisma.$transaction([
      this.prisma.recordView.findMany({
        where,
        orderBy: [{ startedAt: 'desc' }, { id: 'desc' }],
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.prisma.recordView.count({ where }),
    ])
    return { items: rows.map(toSummary), total }
  }
}

function ownedBy({ accountId, organizationId }: RecordOwner) {
  return organizationId ? { organizationId } : { organizationId: null, authorId: accountId }
}

function toSummary(row: RecordView): RecordSummary {
  return { ...row, kind: row.kind as RecordKind, status: row.status as RecordStatus }
}
