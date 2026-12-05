import type { RecordChange, RecordSummary } from '../domain/record-change'

export type RecordOwner = { accountId: string; organizationId: string | null }

export type PageRequest = { page: number; pageSize: number }

export abstract class RecordStore {
  // 'missing': the record has not been created in this copy yet.
  abstract apply(eventId: string, change: RecordChange): Promise<'applied' | 'duplicate' | 'missing'>

  abstract list(owner: RecordOwner, page: PageRequest): Promise<{ items: RecordSummary[]; total: number }>
}
