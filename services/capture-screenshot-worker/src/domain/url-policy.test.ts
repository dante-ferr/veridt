import { describe, expect, it } from 'vitest'
import { isBrowserLocalScheme, isPublicIp, parseWebUrl } from './url-policy'

describe('screenshot worker url-policy', () => {
  it('blocks loopback, RFC1918, link-local metadata, IPv6 private, and IPv4-mapped IPv6 addresses', () => {
    for (const ip of [
      '127.0.0.1',
      '10.0.0.5',
      '172.16.0.10',
      '172.31.255.254',
      '192.168.1.1',
      '169.254.169.254',
      '0.0.0.0',
      '::1',
      'fc00::1',
      'fd12:3456::1',
      'fe80::1',
      '::ffff:127.0.0.1',
      '::ffff:169.254.169.254',
    ]) {
      expect(isPublicIp(ip), ip).toBe(false)
    }
  })

  it('allows public IPv4 and global unicast IPv6 addresses', () => {
    for (const ip of ['93.184.216.34', '1.1.1.1', '2606:2800:220:1:248:1893:25c8:1946']) {
      expect(isPublicIp(ip), ip).toBe(true)
    }
  })

  it('accepts only http/https web URLs and recognizes browser-local schemes', () => {
    expect(parseWebUrl('https://example.com/path')?.hostname).toBe('example.com')
    expect(parseWebUrl('http://example.com/')?.protocol).toBe('http:')
    expect(parseWebUrl('file:///etc/passwd')).toBeNull()
    expect(parseWebUrl('javascript:alert(1)')).toBeNull()
    expect(isBrowserLocalScheme('data:image/png;base64,abc')).toBe(true)
    expect(isBrowserLocalScheme('blob:https://example.com/1')).toBe(true)
    expect(isBrowserLocalScheme('about:blank')).toBe(true)
    expect(isBrowserLocalScheme('http://minio:9000')).toBe(false)
  })
})
