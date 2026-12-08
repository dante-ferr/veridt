import type { CaptureCompletedEvent } from '@veridt/events'
import { completionMessage, type OutboundEmail } from '../domain/message'
import type { ContactDirectory } from './contact-directory'

// REQ 10 and REQ 11.
export class SendCompletionEmail {
  constructor(
    private readonly contacts: ContactDirectory,
    private readonly mailer: { send(message: OutboundEmail): Promise<unknown> },
    private readonly webOrigin: string,
  ) {}

  async execute(event: CaptureCompletedEvent): Promise<'sent' | 'no_account'> {
    const contact = await this.contacts.contactOf(event.data.authorId)
    if (!contact) return 'no_account'
    await this.mailer.send(completionMessage(event, contact, this.webOrigin))
    return 'sent'
  }
}
