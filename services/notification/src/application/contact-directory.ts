export type Contact = { fullName: string; email: string }

export abstract class ContactDirectory {
  // null: the account does not exist. Throws when it cannot be asked.
  abstract contactOf(accountId: string): Promise<Contact | null>
}
