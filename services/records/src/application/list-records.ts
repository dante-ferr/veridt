import type { RecordOwner, PageRequest, RecordStore } from './record-store'

// REQ 12.
export class ListRecords {
  constructor(private readonly store: RecordStore) {}

  async execute(owner: RecordOwner, request: PageRequest) {
    const { items, total } = await this.store.list(owner, request)
    return {
      items: items.map(({ id, title, status, startedAt, finishedAt }) => ({ id, title, status, startedAt, finishedAt })),
      total,
      ...request,
    }
  }
}
