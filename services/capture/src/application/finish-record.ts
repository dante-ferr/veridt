import type { CaptureRecord } from '../domain/record'
import { canTransition } from '../domain/record'
import { recordFinishedEvent, type CompletedEvidenceSummary, type FinalStatus } from '../domain/record-events'
import type { CaptureStore } from './ports'

export type FinishResult = 'finished' | 'not_in_progress'

export async function finishRecord(
  store: CaptureStore,
  record: CaptureRecord,
  status: FinalStatus,
  evidence?: CompletedEvidenceSummary,
  at: Date = new Date(),
): Promise<FinishResult> {
  if (!canTransition(record.status, status)) return 'not_in_progress'
  const done = await store.finish(record.id, status, at, recordFinishedEvent(record, status, at, evidence))
  return done ? 'finished' : 'not_in_progress'
}
