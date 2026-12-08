import { BlockList, isIP } from 'node:net'

const blockedV4 = new BlockList()
for (const [network, prefix] of [
  ['0.0.0.0', 8],
  ['10.0.0.0', 8],
  ['100.64.0.0', 10],
  ['127.0.0.0', 8],
  ['169.254.0.0', 16],
  ['172.16.0.0', 12],
  ['192.168.0.0', 16],
  ['224.0.0.0', 3],
] as const) {
  blockedV4.addSubnet(network, prefix, 'ipv4')
}

const globalV6 = new BlockList()
globalV6.addSubnet('2000::', 3, 'ipv6')

export function isPublicIp(rawAddress: string): boolean {
  const address = rawAddress.trim().replace(/^\[|\]$/g, '').split('%')[0] ?? ''
  const family = isIP(address)
  if (family === 4) return !blockedV4.check(address, 'ipv4')
  if (family !== 6) return false
  // Explicitly reject IPv4-mapped IPv6 addresses (e.g. ::ffff:127.0.0.1).
  const lower = address.toLowerCase()
  if (lower.startsWith('::ffff:')) {
    const mapped = lower.slice(7)
    return isIP(mapped) === 4 && !blockedV4.check(mapped, 'ipv4')
  }
  return globalV6.check(address, 'ipv6')
}

export function parseWebUrl(value: string): URL | null {
  try {
    const url = new URL(value)
    return url.protocol === 'http:' || url.protocol === 'https:' ? url : null
  } catch {
    return null
  }
}

export function isBrowserLocalScheme(value: string): boolean {
  return /^(data|blob):/i.test(value) || value.toLowerCase() === 'about:blank'
}
