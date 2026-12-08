import { ContactDirectory, type Contact } from '../application/contact-directory'
import { CircuitBreaker } from './circuit-breaker'

export class IdentityContactDirectory extends ContactDirectory {
  private readonly breaker = new CircuitBreaker()

  constructor(
    private readonly identityUrl: string,
    private readonly serviceToken: string,
  ) {
    super()
  }

  contactOf(accountId: string): Promise<Contact | null> {
    return this.breaker.run(async () => {
      const response = await fetch(`${this.identityUrl}/v1/internal/accounts/${encodeURIComponent(accountId)}/contact`, {
        headers: { 'x-service-token': this.serviceToken },
        signal: AbortSignal.timeout(2000),
      })
      if (response.status === 404) return null
      if (!response.ok) throw new Error('identity_failed')
      return (await response.json()) as Contact
    })
  }
}
