export type RouteClass = 'public' | 'protected' | 'missing'

const routes: Record<string, RouteClass> = {
  'POST /v1/accounts': 'public',
  'POST /v1/accounts/confirmation': 'public',
  'POST /v1/sessions': 'public',
  'POST /v1/sessions/refresh': 'public',
  'POST /v1/password-recoveries': 'public',
  'POST /v1/password-resets': 'public',
  'GET /v1/keys/jwks': 'public',
  'GET /v1/keys/manifest': 'public',
  'GET /v1/health': 'public',
  'GET /v1/credit-packages': 'protected',
  'GET /v1/credits/balance': 'protected',
  'GET /v1/credit-orders': 'protected',
  'POST /v1/credit-orders': 'protected',
  'GET /v1/me': 'protected',
  'POST /v1/sessions/logout': 'public',
  'POST /v1/captures': 'protected',
  'GET /v1/records': 'protected',
  'POST /v1/organizations': 'protected',
  'GET /v1/organizations/me': 'protected',
  'GET /v1/organizations/me/members': 'protected',
  'GET /v1/organizations/me/invites': 'protected',
  'POST /v1/organizations/me/invites': 'protected',
  'GET /v1/invites/preview': 'protected',
  'POST /v1/invites/accept': 'protected',
}

const withId: [string, RegExp][] = [
  ['GET', /^\/v1\/credit-orders\/[0-9a-f-]{36}$/],
  ['GET', /^\/v1\/captures\/[0-9a-f-]{36}$/],
  ['POST', /^\/v1\/captures\/[0-9a-f-]{36}\/(conclude|cancel)$/],
  ['GET', /^\/v1\/records\/[0-9a-f-]{36}$/],
  ['PATCH', /^\/v1\/organizations\/me\/members\/[0-9a-f-]{36}$/],
  ['DELETE', /^\/v1\/organizations\/me\/(members|invites)\/[0-9a-f-]{36}$/],
  ['POST', /^\/v1\/organizations\/me\/invites\/[0-9a-f-]{36}\/resend$/],
]

export function classifyRoute(method: string, path: string): RouteClass {
  const clean = path.split('?')[0] ?? path
  const exact = routes[`${method.toUpperCase()} ${clean}`]
  if (exact) return exact
  if (withId.some(([verb, path]) => verb === method.toUpperCase() && path.test(clean))) return 'protected'
  return 'missing'
}

export type Upstream = 'identity' | 'payments' | 'capture' | 'records'

export function upstreamFor(path: string): Upstream {
  const clean = path.split('?')[0] ?? path
  if (clean === '/v1/keys/manifest') return 'capture'
  if (
    clean.startsWith('/v1/credit-packages') ||
    clean.startsWith('/v1/credit-orders') ||
    clean.startsWith('/v1/credits')
  ) {
    return 'payments'
  }
  if (/^\/v1\/captures(\/|$)/.test(clean)) return 'capture'
  if (/^\/v1\/records(\/|$)/.test(clean)) return 'records'
  return 'identity'
}

export function isRateLimited(method: string, path: string): boolean {
  const key = `${method.toUpperCase()} ${path.split('?')[0] ?? path}`
  return (
    key === 'POST /v1/sessions' ||
    key === 'POST /v1/sessions/refresh' ||
    key === 'POST /v1/password-recoveries' ||
    key === 'POST /v1/password-resets'
  )
}

export const RATE_LIMIT = 20
export const RATE_WINDOW_MS = 60_000

export function tooManyAttempts(
  buckets: Map<string, { count: number; resetAt: number }>,
  key: string,
  now: number,
  limit = RATE_LIMIT,
  windowMs = RATE_WINDOW_MS,
): boolean {
  if (buckets.size > 10_000) buckets.clear()
  const current = buckets.get(key)
  if (!current || current.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs })
    return false
  }
  current.count += 1
  return current.count > limit
}
