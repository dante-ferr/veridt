export abstract class AuthorDirectory {
  // null when the name cannot be obtained; the record is still shown.
  abstract nameOf(accountId: string): Promise<string | null>
}
