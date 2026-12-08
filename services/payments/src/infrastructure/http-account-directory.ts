import CircuitBreaker from 'opossum'
import { AccountDirectory, AccountDirectoryUnavailable } from '../application/account-directory'
import { fullNameForResponse, type ContactResponse } from './account-response'

type FullNameOfInput = Parameters<AccountDirectory['fullNameOf']>[0]

export class HttpAccountDirectory extends AccountDirectory {
  private readonly breaker: CircuitBreaker<[FullNameOfInput], ContactResponse>

  constructor(
    private readonly identityUrl: string,
    private readonly serviceToken: string,
  ) {
    super()
    this.breaker = new CircuitBreaker((input: FullNameOfInput) => this.get(input), {
      timeout: 2000,
      errorThresholdPercentage: 50,
      resetTimeout: 10000,
      volumeThreshold: 5,
    })
  }

  async fullNameOf(input: FullNameOfInput): Promise<string> {
    try {
      return fullNameForResponse(await this.breaker.fire(input))
    } catch (error) {
      console.error(JSON.stringify({ msg: 'account_directory_unavailable', reason: reason(error) }))
      throw new AccountDirectoryUnavailable()
    }
  }

  // Resolves the status of any answer below 500, so an unknown account does not trip the breaker.
  private async get(input: FullNameOfInput): Promise<ContactResponse> {
    const url = `${this.identityUrl}/v1/internal/accounts/${encodeURIComponent(input.accountId)}/contact`
    const response = await fetch(url, { headers: { 'x-service-token': this.serviceToken } })
    if (response.status >= 500) throw new Error(`identity_status_${response.status}`)
    const body = (await response.json().catch(() => null)) as { fullName?: unknown } | null
    return { httpStatus: response.status, fullName: body?.fullName }
  }
}

function reason(error: unknown): string {
  const code = (error as { code?: string }).code
  return code ?? (error instanceof Error ? error.message : 'unknown')
}
