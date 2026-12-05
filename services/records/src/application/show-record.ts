import { fileCounts } from '../domain/record-change'
import type { AuthorDirectory } from './author-directory'
import type { RecordOwner, RecordStore } from './record-store'

// REQ 13.
export class ShowRecord {
  constructor(
    private readonly store: RecordStore,
    private readonly authors: AuthorDirectory,
  ) {}

  async execute(owner: RecordOwner, id: string) {
    const record = await this.store.find(owner, id)
    if (!record) return null
    const { title, url, kind, status, startedAt, finishedAt, authorId, manifestHash } = record
    const authorName = await this.authors.nameOf(authorId)
    return { id: record.id, title, url, kind, status, startedAt, finishedAt, authorName, manifestHash, ...fileCounts(record) }
  }
}
