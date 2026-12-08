import type { Command } from '../domain/command'
import type { AuditPublisher, Frame, RecordedVideo, RemoteBrowser, SessionOwner } from './ports'

export type EndReason = 'expired' | 'disconnected' | 'browser_failed' | 'concluded' | 'cancelled'

export type Viewer = {
  frame(frame: Frame, pages: number): void
  end(reason: EndReason): void
}

export type SessionInfo = SessionOwner & { url: string; title: string }

// One browser, one viewer, one use.
export class VideoSession {
  readonly startedAt = new Date()
  private viewer: Viewer | null = null
  private lastFrame: Frame | null = null
  private readonly visited = new Set<string>()
  private readonly bursts = new Map<string, NodeJS.Timeout>()
  private timer: NodeJS.Timeout | null = null
  private ended = false
  private input: Promise<unknown> = Promise.resolve()

  constructor(
    readonly info: SessionInfo,
    private readonly browser: RemoteBrowser,
    private readonly audit: AuditPublisher,
    private readonly limitMs: number,
    private readonly onEnd: (reason: EndReason, recording: RecordedVideo | null) => void | Promise<void>,
  ) {}

  async start(): Promise<void> {
    this.timer = setTimeout(() => void this.end('expired'), this.limitMs)
    await this.browser.open(this.info.url, (frame) => {
      this.lastFrame = frame
      if (frame.url.startsWith('http')) this.visited.add(frame.url)
      this.viewer?.frame(frame, this.visited.size)
    })
  }

  // false: someone is already connected or the session is over.
  connect(viewer: Viewer): boolean {
    if (this.viewer || this.ended) return false
    this.viewer = viewer
    if (this.lastFrame) viewer.frame(this.lastFrame, this.visited.size)
    return true
  }

  // Resolves to the pointer shape under a mouse move.
  async run(command: Command): Promise<string | void> {
    if (this.ended) return
    // Pointing is not an action, so it stays out of the trail.
    // In the input queue, so a drag keeps its order.
    if (command.type === 'move') return this.queue(() => this.browser.pointAt(command.x, command.y))
    await this.send(command)
    if (command.type === 'press') this.record('clicked', { x: String(command.x), y: String(command.y) })
    else if (command.type === 'release') return
    // The content typed is never recorded (ADR-007).
    else if (command.type === 'key' || command.type === 'text') this.recordOnce('typed')
    else if (command.type === 'scroll') this.recordOnce('scrolled')
    else if (command.type === 'navigate') this.record('navigated', { url: withoutQuery(command.url) })
    else if (command.type === 'back' || command.type === 'reload') this.record(command.type === 'back' ? 'went_back' : 'reloaded')
  }

  // Input keeps its order; page loads do not hold it back.
  private send(command: Command): Promise<void> {
    if (command.type !== 'press' && command.type !== 'release' && command.type !== 'move' && command.type !== 'key' && command.type !== 'text' && command.type !== 'scroll') return this.browser.run(command)
    return this.queue(() => this.browser.run(command))
  }

  private queue<T>(task: () => Promise<T>): Promise<T> {
    const next = this.input.then(task)
    this.input = next.catch(() => undefined)
    return next
  }

  async end(reason: EndReason): Promise<void> {
    if (this.ended) return
    this.ended = true
    if (this.timer) clearTimeout(this.timer)
    this.viewer?.end(reason)
    const recording = await this.browser.close().catch(() => null)
    await this.onEnd(reason, recording)
  }

  private record(action: string, detail: Record<string, string> = {}): void {
    this.audit.publish(this.info, action, detail).catch(() => {
      console.log(JSON.stringify({ msg: 'audit_failed', action }))
    })
  }

  // One entry per gesture, not per key or wheel tick.
  private recordOnce(action: string): void {
    const pending = this.bursts.get(action)
    if (pending) clearTimeout(pending)
    else this.record(action)
    this.bursts.set(action, setTimeout(() => this.bursts.delete(action), 1000))
  }
}

function withoutQuery(value: string): string {
  const [address = ''] = value.split(/[?#]/)
  return address
}
