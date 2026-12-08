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
  manifestKey: z.string().min(1).optional(),
  artifactCount: z.number().int().nonnegative().optional(),
})

export const captureFailed = event('CaptureFailed', { ...owner, finishedAt: z.string().datetime() })

export const captureCancelled = event('CaptureCancelled', { ...owner, finishedAt: z.string().datetime() })

export const evidenceArtifactKind = z.enum(['screenshot', 'video', 'html', 'metadata'])

export const capturedArtifact = z.object({
  id: z.string().min(1),
  kind: evidenceArtifactKind,
  filename: z.string().min(1),
  mimeType: z.string().min(1),
  objectKey: z.string().min(1),
  sha256: z.string().regex(/^[0-9a-f]{64}$/),
  sizeBytes: z.number().int().nonnegative(),
})

export const capturedTechnicalMetadata = z.object({
  serverIp: z.string().nullable().optional(),
  dnsResolution: z.array(z.string()).optional(),
  tlsCertificate: z
    .object({
      subject: z.string().nullable().optional(),
      issuer: z.string().nullable().optional(),
      validFrom: z.string().nullable().optional(),
      validTo: z.string().nullable().optional(),
      fingerprint256: z.string().nullable().optional(),
    })
    .nullable()
    .optional(),
  httpStatus: z.number().int().nullable().optional(),
  httpHeaders: z.record(z.string()).optional(),
  finalUrl: z.string().nullable().optional(),
  browserVersion: z.string().nullable().optional(),
  viewport: z
    .object({
      width: z.number().int().positive(),
      height: z.number().int().positive(),
    })
    .nullable()
    .optional(),
  htmlArtifactKey: z.string().nullable().optional(),
  htmlSha256: z.string().nullable().optional(),
})

export const captureExecuted = event('CaptureExecuted', {
  ...owner,
  startedAt: z.string().datetime(),
  finishedAt: z.string().datetime(),
  artifacts: z.array(capturedArtifact).min(1),
  technicalMetadata: capturedTechnicalMetadata.optional(),
  manifestKey: z.string().min(1).optional(),
  manifestHash: z.string().regex(/^[0-9a-f]{64}$/).optional(),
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
export type CaptureExecutedEvent = z.infer<typeof captureExecuted>
export type CapturedArtifact = z.infer<typeof capturedArtifact>
export type RecordEvent = z.infer<typeof recordEvent>
export type RecordKind = z.infer<typeof recordKind>
export type RecordStatus = z.infer<typeof recordStatus>
