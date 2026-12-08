import { Module } from '@nestjs/common'
import { CapturesController } from './api/captures.controller'
import { HealthController } from './api/health.controller'
import { RequestAccess } from './api/request-access'
import { CancelRecord } from './application/cancel-record'
import { ConcludeRecord } from './application/conclude-record'
import { CreditReservationPort } from './application/credit-reservation'
import { FailRecord } from './application/fail-record'
import { MembershipPort } from './application/membership'
import { AddressPolicy, CaptureStore, VideoBrowsers } from './application/ports'
import { StartVideo } from './application/start-video'
import { CaptureErrorConsumer } from './infrastructure/capture-error-consumer'
import { Config } from './infrastructure/config'
import { DnsAddressPolicy } from './infrastructure/dns-address-policy'
import { HttpCreditReservation } from './infrastructure/http-credit-reservation'
import { HttpMembership } from './infrastructure/http-membership'
import { OutboxPublisher } from './infrastructure/outbox-publisher'
import { PrismaCaptureStore } from './infrastructure/prisma-capture-store'
import { PrismaService } from './infrastructure/prisma.service'
import { RabbitVideoBrowsers } from './infrastructure/rabbit-video-browsers'

const finishing = [ConcludeRecord, CancelRecord].map((UseCase) => ({
  provide: UseCase,
  useFactory: (store: CaptureStore, browsers: VideoBrowsers) => new UseCase(store, browsers),
  inject: [CaptureStore, VideoBrowsers],
}))

@Module({
  controllers: [HealthController, CapturesController],
  providers: [
    { provide: Config, useFactory: () => Config.read() },
    {
      provide: MembershipPort,
      useFactory: (config: Config) => new HttpMembership(config.identityUrl, config.identityServiceToken),
      inject: [Config],
    },
    {
      provide: CreditReservationPort,
      useFactory: (config: Config) => new HttpCreditReservation(config.paymentsUrl, config.paymentsServiceToken),
      inject: [Config],
    },
    { provide: AddressPolicy, useFactory: () => new DnsAddressPolicy() },
    RequestAccess,
    PrismaService,
    { provide: CaptureStore, useClass: PrismaCaptureStore },
    { provide: VideoBrowsers, useClass: RabbitVideoBrowsers },
    {
      provide: StartVideo,
      useFactory: (store: CaptureStore, browsers: VideoBrowsers, credits: CreditReservationPort, addresses: AddressPolicy) =>
        new StartVideo(store, browsers, credits, addresses),
      inject: [CaptureStore, VideoBrowsers, CreditReservationPort, AddressPolicy],
    },
    ...finishing,
    { provide: FailRecord, useFactory: (store: CaptureStore) => new FailRecord(store), inject: [CaptureStore] },
    OutboxPublisher,
    CaptureErrorConsumer,
  ],
})
export class AppModule {}
