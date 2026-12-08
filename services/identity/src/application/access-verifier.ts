export abstract class AccessVerifier {
  // Resolves to the account id of a valid access token and rejects otherwise.
  abstract verify(input: { token: string }): Promise<{ accountId: string }>
}
