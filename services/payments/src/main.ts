import 'reflect-metadata'
import { RequestMethod } from '@nestjs/common'
import { NestFactory } from '@nestjs/core'
import { HttpErrorFilter } from './api/http'
import { AppModule } from './app.module'
import { CaptureEventConsumer } from './infrastructure/capture-event-consumer'

async function main(): Promise<void> {
  const app = await NestFactory.create(AppModule, { logger: ['error'] })
  app.setGlobalPrefix('v1', {
    exclude: [{ path: 'internal/v1/credit-reservations', method: RequestMethod.POST }],
  })
  app.useGlobalFilters(new HttpErrorFilter())
  app.enableShutdownHooks()
  await app.listen(3000, '0.0.0.0')
  app.get(CaptureEventConsumer).start()
  console.log(JSON.stringify({ msg: 'service_ready', service: 'payments', port: 3000 }))
}

main()
