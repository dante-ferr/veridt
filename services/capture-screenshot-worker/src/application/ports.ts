import type { CapturedArtifact } from '@veridt/events'

export type ScreenshotJob = {
  recordId: string
  authorId: string
  organizationId: string | null
  title: string
  url: string
}

export type CapturedPage = {
  screenshotPng: Buffer
  startedAt: Date
  finishedAt: Date
  technicalMetadata: {
    finalUrl: string
    httpStatus: number | null
    serverIp: string | null
    dnsResolution: string[]
    httpHeaders: Record<string, string>
    browserVersion: string
    viewport: { width: number; height: number }
  }
}

export type CaptureOwner = {
  recordId: string
  authorId: string
  organizationId: string | null
}

export type CaptureExecutedPayload = {
  owner: CaptureOwner
  startedAt: Date
  finishedAt: Date
  artifacts: CapturedArtifact[]
  technicalMetadata: CapturedPage['technicalMetadata']
}

export interface CaptureCoordinator {
  authorizeStart(recordId: string): Promise<boolean>
}

export interface PageCapturer {
  capture(url: string): Promise<CapturedPage>
}

export interface ArtifactUploader {
  upload(input: { objectKey: string; body: Buffer; contentType: string; sha256Hex: string }): Promise<void>
}

export interface CaptureEventPublisher {
  publishExecuted(payload: CaptureExecutedPayload): Promise<void>
  publishErrored(owner: CaptureOwner, reason: string): Promise<void>
}
