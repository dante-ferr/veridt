import type { Command } from '../domain/command'

export type Frame = { data: string; url: string }

export interface RemoteBrowser {
  open(url: string, onFrame: (frame: Frame) => void): Promise<void>
  run(command: Command): Promise<void>
  // Returns the CSS cursor of the element under the pointer.
  pointAt(x: number, y: number): Promise<string>
  close(): Promise<void>
}

export type SessionOwner = { recordId: string; accountId: string; organizationId: string | null }

export interface FailurePublisher {
  errored(owner: SessionOwner, reason: string): Promise<void>
}

export interface AuditPublisher {
  publish(owner: SessionOwner, action: string, detail: Record<string, string>): Promise<void>
}
