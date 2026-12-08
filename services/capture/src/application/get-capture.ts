import type { CaptureRecord } from '../domain/record'
import type { CaptureStore } from './ports'
import type { RequestContext } from './request-context'

export class GetCapture {
  constructor(private readonly store: CaptureStore) {}

  async execute(context: RequestContext, id: string): Promise<CaptureRecord | null> {
    const record = await this.store.find(id)
    if (!record) return null
    if (context.organizationId !== null) {
      return record.organizationId === context.organizationId ? record : null
    }
    return record.organizationId === null && record.authorId === context.accountId ? record : null
  }
}
