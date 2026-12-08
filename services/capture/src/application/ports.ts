import type { RecordEvent } from '@veridt/events'
import type { CaptureRecord } from '../domain/record'
import type { FinalStatus } from '../domain/record-events'

export type StaleCutoffs = {
  queuedBefore: Date
  screenshotInProgressBefore: Date
  videoInProgressBefore: Date
}

export abstract class CaptureStore {
  // The record and its event are written together (outbox).
  abstract create(record: CaptureRecord, event: RecordEvent): Promise<void>
  abstract find(id: string): Promise<CaptureRecord | null>
  // false: the record was no longer queued for screenshot execution.
  abstract beginScreenshot(id: string): Promise<boolean>
  // false: the record could not transition to the requested final status.
  abstract finish(id: string, status: FinalStatus, at: Date, event: RecordEvent): Promise<boolean>
  abstract staleBefore(cutoffs: StaleCutoffs): Promise<CaptureRecord[]>
  abstract videosStartedBefore(limit: Date): Promise<CaptureRecord[]>
}

export type VideoRequest = {
  recordId: string
  accountId: string
  organizationId: string | null
  url: string
  title: string
}

export abstract class VideoBrowsers {
  abstract allocate(request: VideoRequest): Promise<'opened' | 'unavailable'>
  abstract close(recordId: string, reason: 'concluded' | 'cancelled'): Promise<void>
}

export abstract class AddressPolicy {
  abstract isPublic(url: string): Promise<boolean>
}
