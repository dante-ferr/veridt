export type ScreenshotJob = {
  recordId: string
  authorId: string
  organizationId: string | null
  title: string
  url: string
}

export abstract class ScreenshotQueue {
  abstract enqueue(job: ScreenshotJob): Promise<void>
}
