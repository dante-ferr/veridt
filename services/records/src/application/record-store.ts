import type { AuditEntry } from '../domain/audit-entry'
import type { RecordChange, RecordSummary } from '../domain/record-change'

export type RecordOwner = { accountId: string; organizationId: string | null }

export type PageRequest = { page: number; pageSize: number }

export abstract class RecordStore {
  // 'missing': the record has not been created in this copy yet.
  abstract apply(eventId: string, change: RecordChange): Promise<'applied' | 'duplicate' | 'missing'>

  // Writing the same entry again changes nothing.
  abstract appendAudit(entry: AuditEntry): Promise<void>

  // null also for a record of another owner.
  abstract find(owner: RecordOwner, id: string): Promise<RecordSummary | null>

  abstract list(owner: RecordOwner, page: PageRequest): Promise<{ items: RecordSummary[]; total: number }>
}
