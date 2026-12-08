import { Module } from '@nestjs/common'
import { CapturesController } from './api/captures.controller'
import { HealthController } from './api/health.controller'
import { ManifestKeysController } from './api/manifest-keys.controller'
import { RequestAccess } from './api/request-access'
import { BeginScreenshot } from './application/begin-screenshot'
import { CancelRecord } from './application/cancel-record'
import { CompleteScreenshot } from './application/complete-screenshot'
import { ConcludeRecord } from './application/conclude-record'
import { CreditReservationPort } from './application/credit-reservation'
import { EvidenceRepository } from './application/evidence-repository'
import { EvidenceStorage } from './application/evidence-storage'
import { ExpireStaleRecords } from './application/expire-stale-records'
import { FailRecord } from './application/fail-record'
import { GetCapture } from './application/get-capture'
import { ManifestSigner } from './application/manifest-signer'
import { MembershipPort } from './application/membership'
import { AddressPolicy, CaptureStore, VideoBrowsers } from './application/ports'
import { ScreenshotQueue } from './application/screenshot-queue'
import { SealEvidence } from './application/seal-evidence'
import { StartScreenshot } from './application/start-screenshot'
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
import { RabbitScreenshotQueue } from './infrastructure/rabbit-screenshot-queue'
import { RabbitVideoBrowsers } from './infrastructure/rabbit-video-browsers'
import { S3EvidenceStorage } from './infrastructure/s3-evidence-storage'
import { ScreenshotWorkerConsumer } from './infrastructure/screenshot-worker-consumer'
import { StaleRecordExpirer } from './infrastructure/stale-record-expirer'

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
    { provide: ScreenshotQueue, useClass: RabbitScreenshotQueue },
    {
      provide: StartVideo,
      useFactory: (store: CaptureStore, browsers: VideoBrowsers, credits: CreditReservationPort, addresses: AddressPolicy) =>
        new StartVideo(store, browsers, credits, addresses),
      inject: [CaptureStore, VideoBrowsers, CreditReservationPort, AddressPolicy],
    },
    {
      provide: StartScreenshot,
      useFactory: (store: CaptureStore, queue: ScreenshotQueue, credits: CreditReservationPort, addresses: AddressPolicy) =>
        new StartScreenshot(store, queue, credits, addresses),
      inject: [CaptureStore, ScreenshotQueue, CreditReservationPort, AddressPolicy],
    },
    { provide: GetCapture, useFactory: (store: CaptureStore) => new GetCapture(store), inject: [CaptureStore] },
    { provide: BeginScreenshot, useFactory: (store: CaptureStore) => new BeginScreenshot(store), inject: [CaptureStore] },
    {
      provide: CompleteScreenshot,
      useFactory: (store: CaptureStore, seal: SealEvidence) => new CompleteScreenshot(store, seal),
      inject: [CaptureStore, SealEvidence],
    },
    {
      provide: ExpireStaleRecords,
      useFactory: (store: CaptureStore, config: Config) =>
        new ExpireStaleRecords(store, {
          queuedMs: config.queuedTtlMs,
          screenshotInProgressMs: config.screenshotInProgressTtlMs,
          videoInProgressMs: config.videoInProgressTtlMs,
        }),
      inject: [CaptureStore, Config],
    },
    ...finishing,
    { provide: FailRecord, useFactory: (store: CaptureStore) => new FailRecord(store), inject: [CaptureStore] },
    OutboxPublisher,
    CaptureErrorConsumer,
    ScreenshotWorkerConsumer,
    StaleRecordExpirer,
  ],
})
export class AppModule {}
