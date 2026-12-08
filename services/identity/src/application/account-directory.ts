export type DirectoryAccount = { id: string; email: string; fullName: string }

export abstract class AccountDirectory {
  abstract findByEmail(input: { email: string }): Promise<DirectoryAccount | null>
  abstract findById(input: { id: string }): Promise<DirectoryAccount | null>
  abstract listByIds(input: { ids: string[] }): Promise<DirectoryAccount[]>
}
