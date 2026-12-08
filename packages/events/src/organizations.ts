import { z } from 'zod'

export const organizationRole = z.enum(['admin', 'employee', 'consultant'])

export const organizationInviteRequested = z.object({
  type: z.literal('OrganizationInviteRequested'),
  version: z.literal(1),
  id: z.string().uuid(),
  occurredAt: z.string().datetime(),
  data: z.object({
    inviteId: z.string().uuid(),
    organizationName: z.string().min(1),
    email: z.string().email(),
    role: organizationRole,
    token: z.string().min(20),
    expiresAt: z.string().datetime(),
  }),
})

export type OrganizationRole = z.infer<typeof organizationRole>
export type OrganizationInviteRequested = z.infer<typeof organizationInviteRequested>
