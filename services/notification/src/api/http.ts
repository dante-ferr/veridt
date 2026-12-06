import { Controller, Get, Headers, HttpCode, HttpException, Injectable, ServiceUnavailableException } from '@nestjs/common'
import { remoteJwks, verifyAccessToken } from '@veridt/auth'
import { CompletionConsumer } from '../infrastructure/completion-consumer'
import { Config } from '../infrastructure/config'
import { EventConsumer } from '../infrastructure/event-consumer'
import { PrismaService } from '../infrastructure/prisma.service'

@Injectable()
export class TokenChecker {
  private readonly keys: ReturnType<typeof remoteJwks>

  constructor(private readonly config: Config) {
    this.keys = remoteJwks(config.jwksUrl)
  }

  async require(header: string | undefined): Promise<void> {
    const token = bearer(header)
    if (!token) throw new HttpException({ error: 'unauthenticated', message: 'Sign in to continue.' }, 401)
    try {
      await verifyAccessToken(token, this.keys, { issuer: this.config.issuer, audience: this.config.audience })
    } catch {
      throw new HttpException({ error: 'unauthenticated', message: 'Sign in to continue.' }, 401)
    }
  }
}

function bearer(header: string | undefined): string | null {
  if (!header) return null
  const [scheme, token] = header.split(' ')
  if (scheme !== 'Bearer' || !token) return null
  return token
}

@Controller('health')
export class HealthController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly emails: EventConsumer,
    private readonly completions: CompletionConsumer,
  ) {}

  @Get()
  health() {
    return { status: 'ok' }
  }

  // Ready: the database answers and both queues are being consumed (ADR-005).
  @Get('ready')
  async ready() {
    const database = await this.prisma.$queryRaw`SELECT 1`.then(
      () => true,
      () => false,
    )
    const broker = this.emails.consuming && this.completions.consuming
    if (!database || !broker) throw new ServiceUnavailableException({ status: 'unavailable', database, broker })
    return { status: 'ok' }
  }
}

@Controller('session')
export class SessionController {
  constructor(private readonly tokens: TokenChecker) {}

  @Get()
  @HttpCode(204)
  check(@Headers('authorization') authorization?: string) {
    return this.tokens.require(authorization)
  }
}
