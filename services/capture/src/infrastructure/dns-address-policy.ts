import { lookup } from 'node:dns/promises'
import { isIP } from 'node:net'
import { AddressPolicy } from '../application/ports'
import { isPublicIp, parseWebUrl } from '../domain/url-policy'

export class DnsAddressPolicy extends AddressPolicy {
  async isPublic(value: string): Promise<boolean> {
    const url = parseWebUrl(value)
    if (!url) return false
    const host = url.hostname.replace(/^\[|\]$/g, '')
    if (isIP(host)) return isPublicIp(host)
    const addresses = await lookup(host, { all: true }).catch(() => [])
    return addresses.length > 0 && addresses.every(({ address }) => isPublicIp(address))
  }
}
