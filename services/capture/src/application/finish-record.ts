import type { CaptureRecord } from '../domain/record'
import { canTransition } from '../domain/record'
import { recordFinishedEvent, type FinalStatus } from '../domain/record-events'
import type { CaptureStore } from './ports'

export type FinishResult = 'finished' | 'not_in_progress'

export async function finishRecord(store: CaptureStore, record: CaptureRecord, status: FinalStatus): Promise<FinishResult> {
  if (record.status !== 'in_progress' || !canTransition(record.status, status)) return 'not_in_progress'
  const at = new Date()
  const done = await store.finish(record.id, status, at, recordFinishedEvent(record, status, at))
  return done ? 'finished' : 'not_in_progress'
}
