export type ManifestPublicJwk = {
  kty: 'OKP'
  crv: 'Ed25519'
  x: string
  kid: string
  use: 'sig'
  alg: 'EdDSA'
}

export type ManifestJwks = {
  keys: ManifestPublicJwk[]
}

export type ManifestSignature = {
  signature: string
  keyId: string
  algorithm: 'Ed25519'
}

export abstract class ManifestSigner {
  abstract sign(payload: Uint8Array): Promise<ManifestSignature>
  abstract jwks(): Promise<ManifestJwks>
}
