import type { CaptureStore } from './ports'

export class BeginScreenshot {
  constructor(private readonly store: CaptureStore) {}

  async execute(recordId: string): Promise<boolean> {
    return this.store.beginScreenshot(recordId)
  }
}
