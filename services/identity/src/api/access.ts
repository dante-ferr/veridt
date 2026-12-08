import { createHash, timingSafeEqual } from 'node:crypto'
import { HttpException } from '@nestjs/common'
import { AccessVerifier } from '../application/access-verifier'

export function bearer(header: string | undefined): string | null {
  if (!header) return null
  const [scheme, token] = header.split(' ')
  if (scheme !== 'Bearer' || !token) return null
  return token
}

export function unauthenticated(): HttpException {
  return new HttpException({ error: 'unauthenticated', message: 'Sign in to continue.' }, 401)
}

export async function actorFrom(header: string | undefined, verifier: AccessVerifier): Promise<string> {
  const token = bearer(header)
  if (!token) throw unauthenticated()
  try {
    return (await verifier.verify({ token })).accountId
  } catch {
    throw unauthenticated()
  }
}

export function sameSecret(provided: string | undefined, expected: string): boolean {
  const left = createHash('sha256').update(provided ?? '').digest()
  const right = createHash('sha256').update(expected).digest()
  return timingSafeEqual(left, right) && Boolean(provided)
}
