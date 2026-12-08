import type { IdentityEvent } from '@veridt/events'

export abstract class OutboxRepository {
  abstract add(event: IdentityEvent): Promise<void>
}
