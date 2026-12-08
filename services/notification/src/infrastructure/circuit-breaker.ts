// Fails fast after consecutive failures, then lets one call through after a pause (ADR-005).
export class CircuitBreaker {
  private failures = 0
  private openUntil = 0

  constructor(
    private readonly threshold = 5,
    private readonly pauseMs = 30_000,
    private readonly now: () => number = Date.now,
  ) {}

  async run<T>(call: () => Promise<T>): Promise<T> {
    if (this.now() < this.openUntil) throw new Error('circuit_open')
    if (this.failures >= this.threshold) this.openUntil = this.now() + this.pauseMs
    try {
      const result = await call()
      this.failures = 0
      this.openUntil = 0
      return result
    } catch (error) {
      this.failures += 1
      if (this.failures >= this.threshold) this.openUntil = this.now() + this.pauseMs
      throw error
    }
  }
}
