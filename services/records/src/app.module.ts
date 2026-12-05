import { Module } from '@nestjs/common'
import { RecordsController } from './api/records.controller'
import { HealthController } from './api/health.controller'
import { RequestAccess } from './api/request-access'
import { MembershipPort } from './application/membership'
import { Config } from './infrastructure/config'
import { FakeMembership } from './infrastructure/fake-membership'
import { PrismaRecordStore } from './infrastructure/prisma-record-store'
import { PrismaService } from './infrastructure/prisma.service'
import { RecordEventConsumer } from './infrastructure/record-event-consumer'
import { RecordStore } from './application/record-store'
import { ListRecords } from './application/list-records'
import { ShowRecord } from './application/show-record'

@Module({
  controllers: [HealthController, RecordsController],
  providers: [
    { provide: Config, useFactory: () => Config.read() },
    {
      provide: MembershipPort,
      useFactory: (config: Config) => new FakeMembership(config.fakeOrganizationId, config.fakeOrganizationRole),
      inject: [Config],
    },
    RequestAccess,
    PrismaService,
    { provide: RecordStore, useClass: PrismaRecordStore },
    RecordEventConsumer,
    { provide: ListRecords, useFactory: (store: RecordStore) => new ListRecords(store), inject: [RecordStore] },
    { provide: ShowRecord, useFactory: (store: RecordStore) => new ShowRecord(store), inject: [RecordStore] },
  ],
})
export class AppModule {}
