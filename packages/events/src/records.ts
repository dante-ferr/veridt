import { z } from 'zod'

const envelope = {
  version: z.literal(1),
  id: z.string().uuid(),
  occurredAt: z.string().datetime(),
}

export const recordKind = z.enum(['screenshot', 'navigation_video'])
export const recordStatus = z.enum(['queued', 'in_progress', 'completed', 'failed', 'cancelled'])

const owner = {
  recordId: z.string().uuid(),
  authorId: z.string().min(1),
  organizationId: z.string().min(1).nullable(),
}

function event<T extends string, D extends z.ZodRawShape>(type: T, data: D) {
  return z.object({ type: z.literal(type), ...envelope, data: z.object(data) })
}

export const recordCreated = event('RecordCreated', {
  ...owner,
  title: z.string().min(1),
  url: z.string().url(),
  kind: recordKind,
  status: recordStatus,
  startedAt: z.string().datetime(),
})

export const captureCompleted = event('CaptureCompleted', {
  ...owner,
  title: z.string().min(1),
  url: z.string().url(),
  kind: recordKind,
  finishedAt: z.string().datetime(),
  manifestHash: z.string().regex(/^[0-9a-f]{64}$/),
})

export const captureFailed = event('CaptureFailed', { ...owner, finishedAt: z.string().datetime() })

export const captureCancelled = event('CaptureCancelled', { ...owner, finishedAt: z.string().datetime() })

export const captureExecuted = event('CaptureExecuted', {
  ...owner,
  manifestKey: z.string().min(1),
  manifestHash: z.string().regex(/^[0-9a-f]{64}$/),
  startedAt: z.string().datetime(),
  finishedAt: z.string().datetime(),
})

export const captureErrored = event('CaptureErrored', { ...owner, reason: z.string().min(1) })

export const auditEventRecorded = event('AuditEventRecorded', {
  actorId: z.string().min(1),
  organizationId: z.string().min(1).nullable(),
  recordId: z.string().uuid().nullable(),
  action: z.string().min(1),
  traceId: z.string().min(1),
  detail: z.record(z.string()),
})

export const recordEvent = z.discriminatedUnion('type', [
  recordCreated,
  captureCompleted,
  captureFailed,
  captureCancelled,
  captureExecuted,
  captureErrored,
  auditEventRecorded,
])

export type CaptureCompletedEvent = z.infer<typeof captureCompleted>
export type RecordEvent = z.infer<typeof recordEvent>
export type RecordKind = z.infer<typeof recordKind>
export type RecordStatus = z.infer<typeof recordStatus>
