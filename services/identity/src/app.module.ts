import { Module } from '@nestjs/common'
import { AcceptInvite } from './application/accept-invite'
import { AccessVerifier } from './application/access-verifier'
import { AccountDirectory } from './application/account-directory'
import { CancelInvite } from './application/cancel-invite'
import { ChangeMemberRole } from './application/change-member-role'
import { CreateInvite } from './application/create-invite'
import { CreateOrganization } from './application/create-organization'
import { FindMemberRole } from './application/find-member-role'
import { GetMyOrganization } from './application/get-my-organization'
import { IdentityStore } from './application/identity-store'
import { InviteRepository } from './application/invite-repository'
import { InviteTokens } from './application/invite-tokens'
import { ListInvites } from './application/list-invites'
import { ListMembers } from './application/list-members'
import { MembershipRepository } from './application/membership-repository'
import { OrganizationRepository } from './application/organization-repository'
import { OutboxRepository } from './application/outbox-repository'
import { PreviewInvite } from './application/preview-invite'
import { RemoveMember } from './application/remove-member'
import { ResendInvite } from './application/resend-invite'
import { ResolveInvite } from './application/resolve-invite'
import { Transaction } from './application/transaction'
import {
  ConfirmEmail,
  GetAccount,
  LogIn,
  LogOut,
  RefreshSession,
  RegisterAccount,
  RequestPasswordReset,
  ResetPassword,
} from './application/use-cases'
import {
  AccountsController,
  HealthController,
  InternalAccountsController,
  KeysController,
  MeController,
  PasswordRecoveriesController,
  PasswordResetsController,
  SessionsController,
} from './api/http'
import { InternalMembershipsController } from './api/internal-memberships.controller'
import { InvitesController } from './api/invites.controller'
import { OrganizationInvitesController } from './api/organization-invites.controller'
import { OrganizationMembersController } from './api/organization-members.controller'
import { OrganizationsController } from './api/organizations.controller'
import { Config } from './infrastructure/config'
import { HmacInviteTokens } from './infrastructure/hmac-invite-tokens'
import { LocalAccessVerifier } from './infrastructure/local-access-verifier'
import { OutboxPublisher } from './infrastructure/outbox-publisher'
import { PrismaAccountDirectory } from './infrastructure/prisma-account-directory'
import { PrismaIdentityStore } from './infrastructure/prisma-identity-store'
import { PrismaInviteRepository } from './infrastructure/prisma-invite-repository'
import { PrismaMembershipRepository } from './infrastructure/prisma-membership-repository'
import { PrismaOrganizationRepository } from './infrastructure/prisma-organization-repository'
import { PrismaOutboxRepository } from './infrastructure/prisma-outbox-repository'
import { PrismaTransaction } from './infrastructure/prisma-transaction'
import { PrismaService } from './infrastructure/prisma.service'

@Module({
  controllers: [
    AccountsController,
    SessionsController,
    PasswordRecoveriesController,
    PasswordResetsController,
    MeController,
    KeysController,
    HealthController,
    InternalAccountsController,
    OrganizationsController,
    OrganizationMembersController,
    OrganizationInvitesController,
    InvitesController,
    InternalMembershipsController,
  ],
  providers: [
    { provide: Config, useFactory: () => Config.read() },
    PrismaService,
    PrismaIdentityStore,
    { provide: IdentityStore, useExisting: PrismaIdentityStore },
    PrismaTransaction,
    { provide: Transaction, useExisting: PrismaTransaction },
    PrismaOrganizationRepository,
    { provide: OrganizationRepository, useExisting: PrismaOrganizationRepository },
    PrismaMembershipRepository,
    { provide: MembershipRepository, useExisting: PrismaMembershipRepository },
    PrismaInviteRepository,
    { provide: InviteRepository, useExisting: PrismaInviteRepository },
    PrismaAccountDirectory,
    { provide: AccountDirectory, useExisting: PrismaAccountDirectory },
    PrismaOutboxRepository,
    { provide: OutboxRepository, useExisting: PrismaOutboxRepository },
    HmacInviteTokens,
    { provide: InviteTokens, useExisting: HmacInviteTokens },
    LocalAccessVerifier,
    { provide: AccessVerifier, useExisting: LocalAccessVerifier },
    OutboxPublisher,
    RegisterAccount,
    ConfirmEmail,
    LogIn,
    RefreshSession,
    LogOut,
    RequestPasswordReset,
    ResetPassword,
    GetAccount,
    CreateOrganization,
    GetMyOrganization,
    ListMembers,
    ChangeMemberRole,
    RemoveMember,
    ListInvites,
    CreateInvite,
    ResendInvite,
    CancelInvite,
    ResolveInvite,
    PreviewInvite,
    AcceptInvite,
    FindMemberRole,
  ],
})
export class AppModule {}
