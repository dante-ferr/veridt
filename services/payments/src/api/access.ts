import { createHash, timingSafeEqual } from 'node:crypto'
import { HttpException } from '@nestjs/common'
import { verifyAccessToken, type Access, type remoteJwks } from '@veridt/auth'
import type { Config } from '../infrastructure/config'

export async function accessFrom(
  header: string | undefined,
  keys: ReturnType<typeof remoteJwks>,
  config: Pick<Config, 'issuer' | 'audience'>,
): Promise<Access> {
  const token = bearerToken(header)
  if (!token) throw unauthenticated()
  try {
    return await verifyAccessToken(token, keys, { issuer: config.issuer, audience: config.audience })
  } catch {
    throw unauthenticated()
  }
}

export function sameSecret(provided: string | undefined, expected: string): boolean {
  const left = createHash('sha256').update(provided ?? '').digest()
  const right = createHash('sha256').update(expected).digest()
  return timingSafeEqual(left, right) && Boolean(provided)
}

function unauthenticated(): HttpException {
  return new HttpException({ error: 'unauthenticated', message: 'Sign in to continue.' }, 401)
}

export function bearerToken(header: string | undefined): string | null {
  if (!header) return null
  const [scheme, token] = header.split(' ')
  if (scheme !== 'Bearer' || !token) return null
  return token
}
