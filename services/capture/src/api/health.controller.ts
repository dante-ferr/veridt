import { Controller, Get, ServiceUnavailableException } from '@nestjs/common'
import { CaptureErrorConsumer } from '../infrastructure/capture-error-consumer'
import { PrismaService } from '../infrastructure/prisma.service'

@Controller('health')
export class HealthController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly consumer: CaptureErrorConsumer,
  ) {}

  @Get()
  check(): { status: 'ok' } {
    return { status: 'ok' }
  }

  // Ready: the database answers and the queue is being consumed (ADR-005).
  @Get('ready')
  async ready(): Promise<{ status: 'ok' }> {
    const database = await this.prisma.$queryRaw`SELECT 1`.then(
      () => true,
      () => false,
    )
    const broker = this.consumer.consuming
    if (!database || !broker) throw new ServiceUnavailableException({ status: 'unavailable', database, broker })
    return { status: 'ok' }
  }
}
