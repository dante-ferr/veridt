export abstract class InviteTokens {
  abstract create(): string
  abstract hash(input: { token: string }): string
}
