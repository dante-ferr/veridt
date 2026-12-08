import { AccountDirectoryUnavailable } from '../application/account-directory'

export type ContactResponse = {
  httpStatus: number
  fullName: unknown
}

// Only 200 with a non-empty name is an answer; unknown accounts and any other status mean the lookup failed.
export function fullNameForResponse({ httpStatus, fullName }: ContactResponse): string {
  if (httpStatus === 200 && typeof fullName === 'string' && fullName.trim() !== '') return fullName
  throw new AccountDirectoryUnavailable()
}
