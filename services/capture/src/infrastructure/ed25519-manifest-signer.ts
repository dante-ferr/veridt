import { createPrivateKey, createPublicKey, sign as cryptoSign, type KeyObject } from 'node:crypto'
import { ManifestSigner, type ManifestJwks, type ManifestPublicJwk, type ManifestSignature } from '../application/manifest-signer'

export class Ed25519ManifestSigner extends ManifestSigner {
  private readonly privateKey: KeyObject
  private readonly publicJwk: ManifestPublicJwk

  constructor(
    privateKeyPem: string,
    private readonly keyId: string,
  ) {
    super()
    this.privateKey = createPrivateKey(privateKeyPem)
    const exported = createPublicKey(this.privateKey).export({ format: 'jwk' }) as {
      kty?: string
      crv?: string
      x?: string
    }
    if (exported.kty !== 'OKP' || exported.crv !== 'Ed25519' || !exported.x) {
      throw new Error('Manifest signing key must be an Ed25519 private key.')
    }
    this.publicJwk = {
      kty: 'OKP',
      crv: 'Ed25519',
      x: exported.x,
      kid: keyId,
      use: 'sig',
      alg: 'EdDSA',
    }
  }

  async sign(payload: Uint8Array): Promise<ManifestSignature> {
    const signature = cryptoSign(null, payload, this.privateKey).toString('base64url')
    return {
      signature,
      keyId: this.keyId,
      algorithm: 'Ed25519',
    }
  }

  async jwks(): Promise<ManifestJwks> {
    return { keys: [this.publicJwk] }
  }
}
