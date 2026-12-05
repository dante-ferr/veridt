import { Module } from '@nestjs/common'
import { HealthController, SessionController, TokenChecker } from './api/http'
import { ContactDirectory } from './application/contact-directory'
import { SendCompletionEmail } from './application/send-completion-email'
import { CompletionConsumer } from './infrastructure/completion-consumer'
import { IdentityContactDirectory } from './infrastructure/identity-contact-directory'
import { Config } from './infrastructure/config'
import { EventConsumer } from './infrastructure/event-consumer'
import { PrismaService } from './infrastructure/prisma.service'
import { SmtpMailer } from './infrastructure/smtp-mailer'

@Module({
  controllers: [HealthController, SessionController],
  providers: [
    { provide: Config, useFactory: () => Config.read() },
    PrismaService,
    SmtpMailer,
    EventConsumer,
    TokenChecker,
    {
      provide: ContactDirectory,
      useFactory: (config: Config) => new IdentityContactDirectory(config.identityUrl, config.serviceToken),
      inject: [Config],
    },
    {
      provide: SendCompletionEmail,
      useFactory: (contacts: ContactDirectory, mailer: SmtpMailer, config: Config) =>
        new SendCompletionEmail(contacts, mailer, config.webOrigin),
      inject: [ContactDirectory, SmtpMailer, Config],
    },
    CompletionConsumer,
  ],
})
export class AppModule {}
