import { z } from 'zod'
import { organizationRole as role } from '@veridt/events'

export const organizationBody = z.object({ name: z.string() })

export const roleBody = z.object({ role })

export const inviteBody = z.object({ email: z.string(), role: role })

export const acceptBody = z.object({ token: z.string() })

export const previewQuery = z.object({ token: z.string().default('') })
