import { fileCounts } from '../domain/record-change'
import type { RecordOwner, RecordStore } from './record-store'

// REQ 13.
export class ShowRecord {
  constructor(private readonly store: RecordStore) {}

  async execute(owner: RecordOwner, id: string) {
    const record = await this.store.find(owner, id)
    if (!record) return null
    const { title, url, kind, status, startedAt, finishedAt, authorName } = record
    return { id: record.id, title, url, kind, status, startedAt, finishedAt, authorName, ...fileCounts(record) }
  }
}
