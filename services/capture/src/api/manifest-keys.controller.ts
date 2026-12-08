import { Controller, Get } from '@nestjs/common'
import { ManifestSigner, type ManifestJwks } from '../application/manifest-signer'

@Controller('keys')
export class ManifestKeysController {
  constructor(private readonly signer: ManifestSigner) {}

  @Get('manifest')
  manifestKey(): Promise<ManifestJwks> {
    return this.signer.jwks()
  }
}
