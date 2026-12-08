import { lookup } from 'node:dns/promises'
import { isIP } from 'node:net'
import { isBrowserLocalScheme, isPublicIp, parseWebUrl } from '../domain/url-policy'

export type UrlCheckResult =
  | { allowed: true; addresses: string[] }
  | { allowed: false }

export type DnsResolver = (hostname: string) => Promise<string[]>

export class DnsUrlGuard {
  constructor(private readonly resolveHost: DnsResolver = defaultResolveHost) {}

  async checkNavigationUrl(value: string): Promise<UrlCheckResult> {
    const url = parseWebUrl(value)
    if (!url) return { allowed: false }
    return this.checkParsedUrl(url)
  }

  async checkRequestUrl(value: string): Promise<UrlCheckResult> {
    if (isBrowserLocalScheme(value)) return { allowed: true, addresses: [] }
    const url = parseWebUrl(value)
    if (!url) return { allowed: false }
    return this.checkParsedUrl(url)
  }

  private async checkParsedUrl(url: URL): Promise<UrlCheckResult> {
    const host = url.hostname.replace(/^\[|\]$/g, '')
    if (isIP(host)) {
      return isPublicIp(host) ? { allowed: true, addresses: [host] } : { allowed: false }
    }
    const addresses = await this.resolveHost(host).catch(() => [])
    if (addresses.length === 0 || !addresses.every((address) => isPublicIp(address))) {
      return { allowed: false }
    }
    return { allowed: true, addresses }
  }
}

async function defaultResolveHost(hostname: string): Promise<string[]> {
  const answers = await lookup(hostname, { all: true })
  return answers.map((answer) => answer.address)
}
