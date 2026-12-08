import { Module } from '@nestjs/common'
import { CreditReservationsController } from './api/credit-reservations.controller'
import { BalanceController, HealthController, OrdersController, PackagesController } from './api/http'
import { AccountDirectory } from './application/account-directory'
import { ConsumeReservation } from './application/consume-reservation'
import { CreditStore } from './application/credit-store'
import { DispatchCaptureEvent } from './application/dispatch-capture-event'
import { GetCreditBalance } from './application/get-credit-balance'
import { LedgerRepository } from './application/ledger-repository'
import { MembershipDirectory } from './application/membership-directory'
import { OutboxRepository } from './application/outbox-repository'
import { RecordCreditOrder } from './application/record-credit-order'
import { RefundReservation } from './application/refund-reservation'
import { ReservationRepository } from './application/reservation-repository'
import { ResolveWalletOwner } from './application/resolve-wallet-owner'
import { ReserveCredit } from './application/reserve-credit'
import { Transaction } from './application/transaction'
import { GetCreditOrder, ListCreditOrders, ListCreditPackages } from './application/use-cases'
import { WalletRepository } from './application/wallet-repository'
import { CaptureEventConsumer } from './infrastructure/capture-event-consumer'
import { Config } from './infrastructure/config'
import { HttpAccountDirectory } from './infrastructure/http-account-directory'
import { HttpMembershipDirectory } from './infrastructure/http-membership-directory'
import { OutboxPublisher } from './infrastructure/outbox-publisher'
import { PrismaCreditStore } from './infrastructure/prisma-credit-store'
import { PrismaLedgerRepository } from './infrastructure/prisma-ledger-repository'
import { PrismaOutboxRepository } from './infrastructure/prisma-outbox-repository'
import { PrismaReservationRepository } from './infrastructure/prisma-reservation-repository'
import { PrismaTransaction } from './infrastructure/prisma-transaction'
import { PrismaWalletRepository } from './infrastructure/prisma-wallet-repository'
import { PrismaService } from './infrastructure/prisma.service'

@Module({
  controllers: [
    HealthController,
    PackagesController,
    BalanceController,
    OrdersController,
    CreditReservationsController,
  ],
  providers: [
    { provide: Config, useFactory: () => Config.read() },
    PrismaService,
    PrismaTransaction,
    { provide: Transaction, useExisting: PrismaTransaction },
    PrismaCreditStore,
    { provide: CreditStore, useExisting: PrismaCreditStore },
    PrismaWalletRepository,
    { provide: WalletRepository, useExisting: PrismaWalletRepository },
    PrismaLedgerRepository,
    { provide: LedgerRepository, useExisting: PrismaLedgerRepository },
    PrismaReservationRepository,
    { provide: ReservationRepository, useExisting: PrismaReservationRepository },
    PrismaOutboxRepository,
    { provide: OutboxRepository, useExisting: PrismaOutboxRepository },
    {
      provide: MembershipDirectory,
      useFactory: (config: Config) => new HttpMembershipDirectory(config.identityUrl, config.identityServiceToken),
      inject: [Config],
    },
    {
      provide: AccountDirectory,
      useFactory: (config: Config) => new HttpAccountDirectory(config.identityUrl, config.identityServiceToken),
      inject: [Config],
    },
    OutboxPublisher,
    CaptureEventConsumer,
    ResolveWalletOwner,
    ListCreditPackages,
    RecordCreditOrder,
    ListCreditOrders,
    GetCreditOrder,
    GetCreditBalance,
    ReserveCredit,
    ConsumeReservation,
    RefundReservation,
    DispatchCaptureEvent,
  ],
})
export class AppModule {}
