import { Module } from '@nestjs/common'
import { CapturesController } from './api/captures.controller'
import { HealthController } from './api/health.controller'
import { RequestAccess } from './api/request-access'
import { CreditReservationPort } from './application/credit-reservation'
import { MembershipPort } from './application/membership'
import { Config } from './infrastructure/config'
import { FakeCreditReservation } from './infrastructure/fake-credit-reservation'
import { FakeMembership } from './infrastructure/fake-membership'

@Module({
  controllers: [HealthController, CapturesController],
  providers: [
    { provide: Config, useFactory: () => Config.read() },
    {
      provide: MembershipPort,
      useFactory: (config: Config) => new FakeMembership(config.fakeOrganizationId, config.fakeOrganizationRole),
      inject: [Config],
    },
    { provide: CreditReservationPort, useFactory: () => new FakeCreditReservation() },
    RequestAccess,
  ],
})
export class AppModule {}
