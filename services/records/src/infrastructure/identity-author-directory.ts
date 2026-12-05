import { AuthorDirectory } from '../application/author-directory'
import { CircuitBreaker } from './circuit-breaker'

export class IdentityAuthorDirectory extends AuthorDirectory {
  private readonly breaker = new CircuitBreaker()

  constructor(
    private readonly identityUrl: string,
    private readonly serviceToken: string,
  ) {
    super()
  }

  async nameOf(accountId: string): Promise<string | null> {
    try {
      return await this.breaker.run(async () => {
        const response = await fetch(`${this.identityUrl}/v1/internal/accounts/${encodeURIComponent(accountId)}/contact`, {
          headers: { 'x-service-token': this.serviceToken },
          signal: AbortSignal.timeout(2000),
        })
        if (response.status === 404) return null
        if (!response.ok) throw new Error('identity_failed')
        return ((await response.json()) as { fullName: string }).fullName
      })
    } catch {
      console.log(JSON.stringify({ msg: 'author_unavailable' }))
      return null
    }
  }
}
