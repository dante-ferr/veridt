import { generateKeyPairSync } from 'node:crypto'
import { recordEvent, type CaptureExecutedEvent, type RecordEvent } from '@veridt/events'
import { describe, expect, it } from 'vitest'
import { sha256Hex, type ManifestArtifact } from '../domain/evidence-manifest'
import type { CaptureRecord } from '../domain/record'
import { Ed25519ManifestSigner } from '../infrastructure/ed25519-manifest-signer'
import { CompleteCapture } from './complete-capture'
import type { EvidenceRepository, SaveSealedEvidenceInput, StoredEvidenceManifest } from './evidence-repository'
import type { EvidenceStorage, PutImmutableObjectInput } from './evidence-storage'
import type { CaptureStore } from './ports'
import { SealEvidence } from './seal-evidence'

function setup(options?: { kind?: CaptureRecord['kind']; status?: CaptureRecord['status'] }) {
  const kind = options?.kind ?? 'screenshot'
  const initialStatus = options?.status ?? 'in_progress'
  const recordId = '4f0b1a0e-6d2c-4a1e-9b55-0c2a6d9e1f11'
  const record: CaptureRecord = {
    id: recordId,
    title: 'Example proof',
    url: 'https://example.com/',
    kind,
    status: initialStatus,
    authorId: 'user-1',
    organizationId: 'org-1',
    startedAt: new Date('2026-12-08T18:00:00.000Z'),
    finishedAt:
      initialStatus === 'completed' || initialStatus === 'failed' || initialStatus === 'cancelled'
        ? new Date('2026-12-08T18:01:00.000Z')
        : null,
  }

  const records = new Map<string, CaptureRecord>([[recordId, record]])
  const events: RecordEvent[] = []
  const objects = new Map<string, Buffer>()
  const manifests = new Map<string, StoredEvidenceManifest>()

  const store: CaptureStore = {
    create: async () => undefined,
    find: async (id) => records.get(id) ?? null,
    beginScreenshot: async () => false,
    finish: async (id, status, finishedAt, event) => {
      const current = records.get(id)
      if (!current) return false
      if (status === 'completed' && current.status !== 'in_progress') return false
      if (status !== 'completed' && current.status !== 'queued' && current.status !== 'in_progress') return false
      records.set(id, { ...current, status, finishedAt })
      events.push(event)
      return true
    },
    staleBefore: async () => [],
    videosStartedBefore: async () => [],
  }

  const storage: EvidenceStorage = {
    openReadStream: async (key) => {
      const body = objects.get(key)
      if (!body) return null
      return (async function* () {
        yield body
      })()
    },
    putImmutableObject: async (input: PutImmutableObjectInput) => {
      objects.set(input.objectKey, Buffer.from(input.body))
    },
  }

  const repository: EvidenceRepository = {
    saveSealedEvidence: async (input: SaveSealedEvidenceInput) => {
      manifests.set(input.recordId, input.manifest)
    },
    findManifest: async (id) => manifests.get(id) ?? null,
    findArtifacts: async (): Promise<ManifestArtifact[]> => [],
  }

  const { privateKey } = generateKeyPairSync('ed25519')
  const signer = new Ed25519ManifestSigner(
    privateKey.export({ type: 'pkcs8', format: 'pem' }).toString(),
    'capture-test-ed25519',
  )
  const seal = new SealEvidence(storage, signer, repository, () => new Date('2026-12-08T18:00:10.000Z'))

  return {
    recordId,
    complete: new CompleteCapture(store, seal),
    records,
    events,
    objects,
    manifests,
  }
}

function executedEvent(
  recordId: string,
  artifact: { kind: 'screenshot' | 'video'; filename: string; mimeType: string; objectKey: string; sha256: string; sizeBytes: number },
): CaptureExecutedEvent {
  return {
    type: 'CaptureExecuted',
    version: 1,
    id: '4f0b1a0e-6d2c-4a1e-9b55-0c2a6d9e1f99',
    occurredAt: '2026-12-08T18:00:09.000Z',
    data: {
      recordId,
      authorId: 'user-1',
      organizationId: 'org-1',
      startedAt: '2026-12-08T18:00:01.000Z',
      finishedAt: '2026-12-08T18:00:09.000Z',
      artifacts: [{ id: 'art-1', ...artifact }],
      technicalMetadata: { finalUrl: 'https://example.com/', browserVersion: 'Chromium 131' },
    },
  }
}

describe('CompleteCapture', () => {
  it('seals screenshot evidence and emits CaptureCompleted with real manifestHash, manifestKey, and artifactCount', async () => {
    const { recordId, complete, records, events, objects, manifests } = setup({ kind: 'screenshot' })
    const png = Buffer.from('real-png-payload')
    const key = `records/${recordId}/screenshot.png`
    objects.set(key, png)

    const outcome = await complete.execute(
      executedEvent(recordId, {
        kind: 'screenshot',
        filename: 'screenshot.png',
        mimeType: 'image/png',
        objectKey: key,
        sha256: sha256Hex(png),
        sizeBytes: png.byteLength,
      }),
    )
    expect(outcome).toBe('completed')
    expect(records.get(recordId)?.status).toBe('completed')
    const parsed = recordEvent.parse(events[0])
    expect(parsed.type).toBe('CaptureCompleted')
    if (parsed.type === 'CaptureCompleted') {
      expect(parsed.data.manifestHash).toBe(manifests.get(recordId)?.manifestSha256)
      expect(parsed.data.manifestHash).not.toBe('0'.repeat(64))
      expect(parsed.data.manifestKey).toBe(`records/${recordId}/manifest.json`)
      expect(parsed.data.artifactCount).toBe(1)
    }
  })

  it('seals navigation_video evidence and emits CaptureCompleted with real manifestHash', async () => {
    const { recordId, complete, records, events, objects, manifests } = setup({ kind: 'navigation_video' })
    const webm = Buffer.from('fake-webm-video-stream-bytes')
    const key = `records/${recordId}/video.webm`
    objects.set(key, webm)

    const outcome = await complete.execute(
      executedEvent(recordId, {
        kind: 'video',
        filename: 'video.webm',
        mimeType: 'video/webm',
        objectKey: key,
        sha256: sha256Hex(webm),
        sizeBytes: webm.byteLength,
      }),
    )
    expect(outcome).toBe('completed')
    expect(records.get(recordId)?.status).toBe('completed')
    const parsed = recordEvent.parse(events[0])
    expect(parsed.type).toBe('CaptureCompleted')
    if (parsed.type === 'CaptureCompleted') {
      expect(parsed.data.kind).toBe('navigation_video')
      expect(parsed.data.manifestHash).toBe(manifests.get(recordId)?.manifestSha256)
      expect(parsed.data.manifestHash).not.toBe('0'.repeat(64))
      expect(parsed.data.manifestKey).toBe(`records/${recordId}/manifest.json`)
      expect(parsed.data.artifactCount).toBe(1)
    }
  })

  it('fails the record and emits CaptureFailed when artifact SHA-256 is tampered', async () => {
    const { recordId, complete, records, events, objects } = setup({ kind: 'navigation_video' })
    const tampered = Buffer.from('tampered-video-bytes')
    const key = `records/${recordId}/video.webm`
    objects.set(key, tampered)

    const outcome = await complete.execute(
      executedEvent(recordId, {
        kind: 'video',
        filename: 'video.webm',
        mimeType: 'video/webm',
        objectKey: key,
        sha256: sha256Hex('original-video-bytes'),
        sizeBytes: tampered.byteLength,
      }),
    )
    expect(outcome).toBe('failed')
    expect(records.get(recordId)?.status).toBe('failed')
    expect(events.map((e) => recordEvent.parse(e).type)).toEqual(['CaptureFailed'])
  })

  it('is idempotent and ignores late messages when the record is already terminal', async () => {
    for (const terminal of ['completed', 'failed', 'cancelled'] as const) {
      const { recordId, complete, events, objects, manifests } = setup({ kind: 'navigation_video', status: terminal })
      const webm = Buffer.from('late-video')
      const key = `records/${recordId}/video.webm`
      objects.set(key, webm)

      const outcome = await complete.execute(
        executedEvent(recordId, {
          kind: 'video',
          filename: 'video.webm',
          mimeType: 'video/webm',
          objectKey: key,
          sha256: sha256Hex(webm),
          sizeBytes: webm.byteLength,
        }),
      )
      expect(outcome).toBe('ignored')
      expect(events).toHaveLength(0)
      expect(manifests.size).toBe(0)
    }
  })
})
