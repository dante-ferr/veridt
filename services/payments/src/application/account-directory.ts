export class AccountDirectoryUnavailable extends Error {
  constructor() {
    super('account_directory_unavailable')
    this.name = 'AccountDirectoryUnavailable'
  }
}

export abstract class AccountDirectory {
  // Returns the account's full name; throws AccountDirectoryUnavailable when identity cannot answer or the account is unknown.
  abstract fullNameOf(input: { accountId: string }): Promise<string>
}
