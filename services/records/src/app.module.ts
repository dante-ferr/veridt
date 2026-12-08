import { Module } from '@nestjs/common'
import { RecordsController } from './api/records.controller'
import { HealthController } from './api/health.controller'
import { RequestAccess } from './api/request-access'
import { MembershipPort } from './application/membership'
import { Config } from './infrastructure/config'
import { HttpMembership } from './infrastructure/http-membership'

@Module({
  controllers: [HealthController, RecordsController],
  providers: [
    { provide: Config, useFactory: () => Config.read() },
    {
      provide: MembershipPort,
      useFactory: (config: Config) => new HttpMembership(config.identityUrl, config.identityServiceToken),
      inject: [Config],
    },
    RequestAccess,
  ],
})
export class AppModule {}
