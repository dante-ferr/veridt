import type { CaptureRecord } from '../domain/record'
import type { CaptureStore } from './ports'
import type { RequestContext } from './request-context'

// Only the author ends a live session, in the same context it was started in.
export async function ownedRecord(store: CaptureStore, context: RequestContext, id: string): Promise<CaptureRecord | null> {
  const record = await store.find(id)
  const owned = record?.authorId === context.accountId && record.organizationId === context.organizationId
  return owned ? record : null
}
