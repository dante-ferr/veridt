import type { CreditReturned } from '@veridt/events'

export abstract class OutboxRepository {
  abstract add(event: CreditReturned): Promise<void>
}
