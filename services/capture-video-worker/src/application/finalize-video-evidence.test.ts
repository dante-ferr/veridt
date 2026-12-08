import { createHash } from 'node:crypto'
import { existsSync } from 'node:fs'
import { mkdtemp, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { FinalizeVideoEvidence } from './finalize-video-evidence'
import type { CaptureExecutedPayload, SessionOwner, UploadVideoFileInput } from './ports'

const owner: SessionOwner = {
  recordId: '4f0b1a0e-6d2c-4a1e-9b55-0c2a6d9e1f11',
  accountId: 'user-1',
  organizationId: 'org-1',
}

describe('FinalizeVideoEvidence', () => {
  it('hashes the webm stream, uploads to MinIO, publishes CaptureExecuted, and cleans up tempDir', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'veridt-video-test-'))
    const filePath = join(dir, 'recording.webm')
    const content = Buffer.from('fake-webm-video-content-12345')
    await writeFile(filePath, content)

    const uploaded: UploadVideoFileInput[] = []
    const executed: CaptureExecutedPayload[] = []
    const errors: string[] = []

    const useCase = new FinalizeVideoEvidence(
      { uploadFile: async (input) => void uploaded.push(input) },
      { executed: async (payload) => void executed.push(payload) },
      { errored: async (_owner, reason) => void errors.push(reason) },
    )

    const outcome = await useCase.execute({
      owner,
      startedAt: new Date('2026-12-08T19:00:00.000Z'),
      finishedAt: new Date('2026-12-08T19:00:30.000Z'),
      recording: {
        videoPath: filePath,
        tempDir: dir,
        finalUrl: 'https://example.com/',
        browserVersion: 'Chromium 131',
        viewport: { width: 1280, height: 720 },
      },
    })

    const expectedHash = createHash('sha256').update(content).digest('hex')
    expect(outcome).toBe('executed')
    expect(errors).toEqual([])
    expect(uploaded).toEqual([
      {
        objectKey: `records/${owner.recordId}/video.webm`,
        filePath,
        contentType: 'video/webm',
        sizeBytes: content.byteLength,
        sha256Hex: expectedHash,
      },
    ])
    expect(executed).toHaveLength(1)
    expect(executed[0]?.artifacts[0]?.kind).toBe('video')
    expect(executed[0]?.artifacts[0]?.sha256).toBe(expectedHash)
    expect(existsSync(dir)).toBe(false)
  })

  it('publishes CaptureErrored and still cleans up tempDir when upload fails', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'veridt-video-fail-'))
    const filePath = join(dir, 'recording.webm')
    await writeFile(filePath, Buffer.from('video-bytes'))

    const errors: string[] = []
    const useCase = new FinalizeVideoEvidence(
      {
        uploadFile: async () => {
          throw new Error('s3_unavailable')
        },
      },
      { executed: async () => undefined },
      { errored: async (_owner, reason) => void errors.push(reason) },
    )

    const outcome = await useCase.execute({
      owner,
      startedAt: new Date('2026-12-08T19:00:00.000Z'),
      finishedAt: new Date('2026-12-08T19:00:30.000Z'),
      recording: {
        videoPath: filePath,
        tempDir: dir,
        finalUrl: 'https://example.com/',
        browserVersion: 'Chromium 131',
        viewport: { width: 1280, height: 720 },
      },
    })

    expect(outcome).toBe('errored')
    expect(errors).toEqual(['upload_failed'])
    expect(existsSync(dir)).toBe(false)
  })
})
