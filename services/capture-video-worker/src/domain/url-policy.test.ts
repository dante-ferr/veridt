import { describe, expect, it } from 'vitest'
import { isBrowserLocalScheme, isPublicIp, parseWebUrl } from './url-policy'

describe('url policy', () => {
  it('refuses internal addresses', () => {
    for (const ip of ['127.0.0.1', '10.1.2.3', '172.18.0.2', '192.168.0.1', '169.254.169.254', '::1', 'fd00::1', '::ffff:127.0.0.1']) {
      expect(isPublicIp(ip), ip).toBe(false)
    }
    expect(isPublicIp('93.184.216.34')).toBe(true)
  })

  it('accepts only http and https and recognizes browser-local schemes', () => {
    expect(parseWebUrl('https://example.com')).not.toBeNull()
    expect(parseWebUrl('file:///etc/passwd')).toBeNull()
    expect(isBrowserLocalScheme('data:image/png;base64,abc')).toBe(true)
    expect(isBrowserLocalScheme('blob:https://example.com/1')).toBe(true)
    expect(isBrowserLocalScheme('about:blank')).toBe(true)
    expect(isBrowserLocalScheme('http://minio:9000')).toBe(false)
  })
})
