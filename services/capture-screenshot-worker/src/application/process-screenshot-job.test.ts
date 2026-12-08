import { createHash } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import {
  CaptureBlockedError,
  CaptureTimeoutError,
  ProcessScreenshotJob,
} from './process-screenshot-job'
import type { CaptureExecutedPayload, CaptureOwner, ScreenshotJob } from './ports'

const sampleJob: ScreenshotJob = {
  recordId: '4f0b1a0e-6d2c-4a1e-9b55-0c2a6d9e1f11',
  authorId: 'user-1',
  organizationId: 'org-1',
  title: 'Example',
  url: 'https://example.com/',
}

describe('ProcessScreenshotJob', () => {
  it('authorizes, captures, uploads PNG with SHA-256, and publishes CaptureExecuted', async () => {
    const png = Buffer.from('fake-fullpage-png')
    const uploaded: { objectKey: string; sha256Hex: string; size: number }[] = []
    const executed: CaptureExecutedPayload[] = []
    const errored: { owner: CaptureOwner; reason: string }[] = []

    const processor = new ProcessScreenshotJob(
      { authorizeStart: async () => true },
      {
        capture: async () => ({
          screenshotPng: png,
          startedAt: new Date('2026-12-08T18:00:00.000Z'),
          finishedAt: new Date('2026-12-08T18:00:05.000Z'),
          technicalMetadata: {
            finalUrl: 'https://example.com/',
            httpStatus: 200,
            serverIp: '93.184.216.34',
            dnsResolution: ['93.184.216.34'],
            httpHeaders: { 'content-type': 'text/html' },
            browserVersion: 'Chromium 131',
            viewport: { width: 1440, height: 900 },
          },
        }),
      },
      {
        upload: async (input) => {
          uploaded.push({ objectKey: input.objectKey, sha256Hex: input.sha256Hex, size: input.body.byteLength })
        },
      },
      {
        publishExecuted: async (payload) => void executed.push(payload),
        publishErrored: async (owner, reason) => void errored.push({ owner, reason }),
      },
    )

    expect(await processor.execute(sampleJob)).toBe('executed')
    expect(errored).toHaveLength(0)
    expect(uploaded).toEqual([
      {
        objectKey: `records/${sampleJob.recordId}/screenshot.png`,
        sha256Hex: createHash('sha256').update(png).digest('hex'),
        size: png.byteLength,
      },
    ])
    expect(executed).toHaveLength(1)
    expect(executed[0]?.artifacts[0]?.sha256).toBe(uploaded[0]?.sha256Hex)
    expect(executed[0]?.owner.organizationId).toBe('org-1')
  })

  it('skips work without opening browser or publishing events when start is not authorized', async () => {
    let captureCalled = false
    let eventsPublished = 0

    const processor = new ProcessScreenshotJob(
      { authorizeStart: async () => false },
      {
        capture: async () => {
          captureCalled = true
          throw new Error('should_not_run')
        },
      },
      { upload: async () => undefined },
      {
        publishExecuted: async () => void (eventsPublished += 1),
        publishErrored: async () => void (eventsPublished += 1),
      },
    )

    expect(await processor.execute(sampleJob)).toBe('skipped')
    expect(captureCalled).toBe(false)
    expect(eventsPublished).toBe(0)
  })

  it('publishes CaptureErrored with blocked_address or timeout on SSRF/timeout failures', async () => {
    const reasons: string[] = []

    const blockedProcessor = new ProcessScreenshotJob(
      { authorizeStart: async () => true },
      {
        capture: async () => {
          throw new CaptureBlockedError()
        },
      },
      { upload: async () => undefined },
      {
        publishExecuted: async () => undefined,
        publishErrored: async (_owner, reason) => void reasons.push(reason),
      },
    )

    const timeoutProcessor = new ProcessScreenshotJob(
      { authorizeStart: async () => true },
      {
        capture: async () => {
          throw new CaptureTimeoutError()
        },
      },
      { upload: async () => undefined },
      {
        publishExecuted: async () => undefined,
        publishErrored: async (_owner, reason) => void reasons.push(reason),
      },
    )

    expect(await blockedProcessor.execute(sampleJob)).toBe('errored')
    expect(await timeoutProcessor.execute(sampleJob)).toBe('errored')
    expect(reasons).toEqual(['blocked_address', 'timeout'])
  })
})
