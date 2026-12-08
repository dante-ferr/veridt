import { Injectable } from '@nestjs/common'
import { InviteTokens } from '../application/invite-tokens'
import { Config } from './config'
import { digest, opaqueToken } from './crypto'

@Injectable()
export class HmacInviteTokens extends InviteTokens {
  constructor(private readonly config: Config) {
    super()
  }

  create(): string {
    return opaqueToken()
  }

  hash(input: { token: string }): string {
    return digest(input.token, this.config.tokenHmacKey)
  }
}
