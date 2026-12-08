import { Module } from '@nestjs/common'
import { CapturesController } from './api/captures.controller'
import { HealthController } from './api/health.controller'
import { ManifestKeysController } from './api/manifest-keys.controller'
import { RequestAccess } from './api/request-access'
import { CancelRecord } from './application/cancel-record'
import { ConcludeRecord } from './application/conclude-record'
import { CreditReservationPort } from './application/credit-reservation'
import { EvidenceRepository } from './application/evidence-repository'
import { EvidenceStorage } from './application/evidence-storage'
import { FailRecord } from './application/fail-record'
import { ManifestSigner } from './application/manifest-signer'
import { MembershipPort } from './application/membership'
import { AddressPolicy, CaptureStore, VideoBrowsers } from './application/ports'
import { SealEvidence } from './application/seal-evidence'
import { StartVideo } from './application/start-video'
import { CaptureErrorConsumer } from './infrastructure/capture-error-consumer'
import { Config } from './infrastructure/config'
import { DnsAddressPolicy } from './infrastructure/dns-address-policy'
import { Ed25519ManifestSigner } from './infrastructure/ed25519-manifest-signer'
import { HttpCreditReservation } from './infrastructure/http-credit-reservation'
import { HttpMembership } from './infrastructure/http-membership'
import { OutboxPublisher } from './infrastructure/outbox-publisher'
import { PrismaCaptureStore } from './infrastructure/prisma-capture-store'
import { PrismaEvidenceRepository } from './infrastructure/prisma-evidence-repository'
import { PrismaService } from './infrastructure/prisma.service'
import { RabbitVideoBrowsers } from './infrastructure/rabbit-video-browsers'
import { S3EvidenceStorage } from './infrastructure/s3-evidence-storage'

const finishing = [ConcludeRecord, CancelRecord].map((UseCase) => ({
  provide: UseCase,
  useFactory: (store: CaptureStore, browsers: VideoBrowsers) => new UseCase(store, browsers),
  inject: [CaptureStore, VideoBrowsers],
}))

@Module({
  controllers: [HealthController, CapturesController, ManifestKeysController],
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
    { provide: EvidenceRepository, useClass: PrismaEvidenceRepository },
    {
      provide: EvidenceStorage,
      useFactory: (config: Config) =>
        new S3EvidenceStorage({
          endpoint: config.s3Endpoint,
          region: config.s3Region,
          bucket: config.s3Bucket,
          accessKeyId: config.s3AccessKey,
          secretAccessKey: config.s3SecretKey,
        }),
      inject: [Config],
    },
    {
      provide: ManifestSigner,
      useFactory: (config: Config) => new Ed25519ManifestSigner(config.manifestSigningPem, config.manifestSigningKeyId),
      inject: [Config],
    },
    {
      provide: SealEvidence,
      useFactory: (storage: EvidenceStorage, signer: ManifestSigner, repository: EvidenceRepository) =>
        new SealEvidence(storage, signer, repository),
      inject: [EvidenceStorage, ManifestSigner, EvidenceRepository],
    },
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
