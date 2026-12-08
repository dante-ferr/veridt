import type { CapturedArtifact } from '@veridt/events'
import type { Command } from '../domain/command'

export type Frame = { data: string; url: string }

export type RecordedVideo = {
  videoPath: string | null
  tempDir: string | null
  finalUrl: string
  browserVersion: string
  viewport: { width: number; height: number }
}

export interface RemoteBrowser {
  open(url: string, onFrame: (frame: Frame) => void): Promise<void>
  run(command: Command): Promise<void>
  // Returns the CSS cursor of the element under the pointer.
  pointAt(x: number, y: number): Promise<string>
  close(): Promise<RecordedVideo | null>
}

export type SessionOwner = { recordId: string; accountId: string; organizationId: string | null }

export interface FailurePublisher {
  errored(owner: SessionOwner, reason: string): Promise<void>
}

export interface AuditPublisher {
  publish(owner: SessionOwner, action: string, detail: Record<string, string>): Promise<void>
}

export type UploadVideoFileInput = {
  objectKey: string
  filePath: string
  contentType: string
  sizeBytes: number
  sha256Hex: string
}

export interface VideoFileUploader {
  uploadFile(input: UploadVideoFileInput): Promise<void>
}

export type CaptureExecutedPayload = {
  owner: SessionOwner
  startedAt: Date
  finishedAt: Date
  artifacts: CapturedArtifact[]
  technicalMetadata: {
    finalUrl: string
    browserVersion: string
    viewport: { width: number; height: number }
  }
}

export interface CaptureExecutedPublisher {
  executed(payload: CaptureExecutedPayload): Promise<void>
}
