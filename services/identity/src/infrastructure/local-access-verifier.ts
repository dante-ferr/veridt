import { createPublicKey } from 'node:crypto'
import { Injectable } from '@nestjs/common'
import { verifyAccessToken } from '@veridt/auth'
import { AccessVerifier } from '../application/access-verifier'
import { Config } from './config'

// Identity signs the access tokens, so it verifies them against its own public key.
@Injectable()
export class LocalAccessVerifier extends AccessVerifier {
  private readonly publicKey: ReturnType<typeof createPublicKey>

  constructor(private readonly config: Config) {
    super()
    this.publicKey = createPublicKey(config.jwtPem)
  }

  async verify(input: { token: string }): Promise<{ accountId: string }> {
    const access = await verifyAccessToken(input.token, async () => this.publicKey, {
      issuer: this.config.issuer,
      audience: this.config.audience,
    })
    return { accountId: access.sub }
  }
}
