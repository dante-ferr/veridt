import { lookup } from 'node:dns/promises'

// The gateways are the only callers the worker believes (ADR-001), found by their service name.
export function gatewayCheck(host: string, cacheMs = 5000): (address: string | undefined) => Promise<boolean> {
  let known: { addresses: Set<string>; until: number } | null = null
  return async (address) => {
    if (!address) return false
    if (!known || known.until < Date.now()) {
      const found = await lookup(host, { all: true, family: 4 }).catch(() => [])
      known = { addresses: new Set(found.map((item) => item.address)), until: Date.now() + cacheMs }
    }
    return known.addresses.has(address.replace(/^::ffff:/, ''))
  }
}
