import { chromium } from 'playwright'
import type { CapturedPage, PageCapturer } from '../application/ports'
import { CaptureBlockedError, CaptureTimeoutError } from '../application/process-screenshot-job'
import { isPublicIp } from '../domain/url-policy'
import { DnsUrlGuard } from './dns-url-guard'

const defaultViewport = { width: 1440, height: 900 }
const keptHeaders = ['content-type', 'server', 'date', 'last-modified', 'etag', 'cache-control', 'location']

export class PlaywrightPageCapturer implements PageCapturer {
  constructor(
    private readonly guard: DnsUrlGuard = new DnsUrlGuard(),
    private readonly pageTimeoutMs: number = 45_000,
  ) {}

  async capture(url: string): Promise<CapturedPage> {
    const initialCheck = await this.guard.checkNavigationUrl(url)
    if (!initialCheck.allowed) {
      throw new CaptureBlockedError('Initial URL is not a public web address.')
    }

    const startedAt = new Date()
    const browser = await chromium.launch({ headless: true })
    let blockedMainNavigation = false
    const resolvedIps = new Set<string>(initialCheck.addresses)

    try {
      const browserVersion = `Chromium ${browser.version()}`
      const context = await browser.newContext({
        viewport: defaultViewport,
        ignoreHTTPSErrors: false,
      })
      const page = await context.newPage()

      await context.route('**/*', async (route) => {
        const request = route.request()
        const requestUrl = request.url()
        const isMainNav = request.isNavigationRequest() && request.frame() === page.mainFrame()

        const check = isMainNav
          ? await this.guard.checkNavigationUrl(requestUrl)
          : await this.guard.checkRequestUrl(requestUrl)

        if (!check.allowed) {
          if (isMainNav) blockedMainNavigation = true
          await route.abort('blockedbyclient')
          return
        }

        if (isMainNav) {
          for (const address of check.addresses) resolvedIps.add(address)
        }
        await route.continue()
      })

      let response
      try {
        response = await page.goto(url, {
          waitUntil: 'networkidle',
          timeout: this.pageTimeoutMs,
        })
      } catch (error: unknown) {
        if (blockedMainNavigation) {
          throw new CaptureBlockedError('Navigation or redirect target is blocked.')
        }
        // If networkidle times out on chatty sites after DOM loaded, check whether the page loaded cleanly.
        if (isTimeoutError(error) && page.url() !== 'about:blank') {
          const finalCheck = await this.guard.checkNavigationUrl(page.url())
          if (!finalCheck.allowed) {
            throw new CaptureBlockedError('Final navigation URL is blocked.')
          }
        } else if (isTimeoutError(error)) {
          throw new CaptureTimeoutError('Page navigation timed out.')
        } else {
          throw error
        }
      }

      if (blockedMainNavigation) {
        throw new CaptureBlockedError('Navigation or redirect target is blocked.')
      }

      const finalUrl = page.url()
      const finalCheck = await this.guard.checkNavigationUrl(finalUrl)
      if (!finalCheck.allowed) {
        throw new CaptureBlockedError('Final URL is blocked.')
      }
      for (const address of finalCheck.addresses) resolvedIps.add(address)

      let serverIp: string | null = null
      if (response) {
        const remote = await response.serverAddr().catch(() => null)
        if (remote?.ipAddress) {
          if (!isPublicIp(remote.ipAddress)) {
            throw new CaptureBlockedError('Connected server IP is not public.')
          }
          serverIp = remote.ipAddress
          resolvedIps.add(remote.ipAddress)
        }
      }

      const screenshotPng = await page.screenshot({
        type: 'png',
        fullPage: true,
        timeout: this.pageTimeoutMs,
      })

      const finishedAt = new Date()
      const rawHeaders: Record<string, string> = response ? await response.allHeaders().catch(() => ({})) : {}
      const httpHeaders: Record<string, string> = {}
      for (const name of keptHeaders) {
        const value = rawHeaders[name]
        if (typeof value === 'string') httpHeaders[name] = value
      }

      return {
        screenshotPng: Buffer.from(screenshotPng),
        startedAt,
        finishedAt,
        technicalMetadata: {
          finalUrl,
          httpStatus: response ? response.status() : null,
          serverIp: serverIp ?? Array.from(resolvedIps)[0] ?? null,
          dnsResolution: Array.from(resolvedIps),
          httpHeaders,
          browserVersion,
          viewport: defaultViewport,
        },
      }
    } finally {
      await browser.close().catch(() => undefined)
    }
  }
}

function isTimeoutError(error: unknown): boolean {
  return error instanceof Error && (error.name === 'TimeoutError' || /timeout/i.test(error.message))
}
