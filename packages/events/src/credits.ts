import { z } from 'zod'

const envelope = {
  version: z.literal(1),
  id: z.string().uuid(),
  occurredAt: z.string().datetime(),
}

export const walletOwnerType = z.enum(['account', 'organization'])

export const creditReturned = z.object({
  type: z.literal('CreditReturned'),
  ...envelope,
  data: z.object({
    recordId: z.string().uuid(),
    ownerType: walletOwnerType,
    ownerId: z.string().min(1),
    amount: z.number().int().positive(),
  }),
})

export const creditEvent = z.discriminatedUnion('type', [creditReturned])

export type CreditReturned = z.infer<typeof creditReturned>
export type CreditEvent = z.infer<typeof creditEvent>
