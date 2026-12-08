import { randomUUID } from 'node:crypto'
import { lookup } from 'node:dns/promises'
import { mkdir } from 'node:fs/promises'
import { isIP } from 'node:net'
import { join } from 'node:path'
import { chromium, type Browser, type BrowserContext, type Page } from 'playwright'
import type { Frame, RecordedVideo, RemoteBrowser } from '../application/ports'
import { viewport, type Command } from '../domain/command'
import { isBrowserLocalScheme, isPublicIp, parseWebUrl } from '../domain/url-policy'

const loadTimeout = 30_000

export class PlaywrightBrowser implements RemoteBrowser {
  private browser: Browser | null = null
  private context: BrowserContext | null = null
  private page: Page | null = null
  private tempDir: string | null = null
  private lastUrl = ''

  constructor(private readonly recordId: string) {}

  async open(url: string, onFrame: (frame: Frame) => void): Promise<void> {
    if (!(await isAllowedNavigation(url))) throw new Error('blocked_url')
    const tempDir = join('/tmp', `veridt-video-${this.recordId}-${randomUUID().slice(0, 8)}`)
    await mkdir(tempDir, { recursive: true })
    this.tempDir = tempDir
    this.lastUrl = url

    this.browser = await chromium.launch()
    const context = await this.browser.newContext({
      viewport,
      recordVideo: { dir: tempDir, size: viewport },
    })
    this.context = context

    // Blocks private IPs and internal Docker services (minio, rabbitmq, identity, gateway) on requests and redirects.
    await context.route('**/*', async (route) => {
      const request = route.request()
      const targetUrl = request.url()
      const allowed = request.isNavigationRequest()
        ? await isAllowedNavigation(targetUrl)
        : await isAllowedSubresource(targetUrl)
      if (allowed) await route.continue()
      else await route.abort('blockedbyclient')
    })

    const page = await context.newPage()
    this.page = page

    // Only one page is transmitted, so new tabs open in it.
    context.on('page', (popup) => {
      popup
        .waitForLoadState('domcontentloaded')
        .then(async () => {
          const target = popup.url()
          await popup.close()
          if (await isAllowedNavigation(target)) {
            await page.goto(target, { timeout: loadTimeout })
          }
        })
        .catch(() => undefined)
    })

    const cdp = await context.newCDPSession(page)
    cdp.on('Page.screencastFrame', ({ data, sessionId }) => {
      const currentUrl = page.url()
      if (currentUrl && currentUrl !== 'about:blank') this.lastUrl = currentUrl
      onFrame({ data, url: currentUrl })
      cdp.send('Page.screencastFrameAck', { sessionId }).catch(() => undefined)
    })
    await cdp.send('Page.startScreencast', {
      format: 'jpeg',
      quality: 60,
      maxWidth: viewport.width,
      maxHeight: viewport.height,
    })

    // A slow or broken site still leaves the session usable.
    page.goto(url, { waitUntil: 'domcontentloaded', timeout: loadTimeout }).catch(() => undefined)
  }

  async run(command: Command): Promise<void> {
    const page = this.page
    if (!page) return
    switch (command.type) {
      case 'press':
        await page.mouse.move(command.x, command.y)
        await page.mouse.down({ clickCount: command.count })
        break
      case 'release':
        await page.mouse.move(command.x, command.y)
        await page.mouse.up({ clickCount: command.count })
        break
      case 'scroll':
        await page.mouse.wheel(command.dx, command.dy)
        break
      case 'key':
        await page.keyboard.press(command.key)
        break
      case 'text':
        await page.keyboard.type(command.text)
        break
      case 'navigate':
        if (await isAllowedNavigation(command.url)) await page.goto(command.url, { timeout: loadTimeout })
        break
      case 'back':
        await page.goBack({ timeout: loadTimeout })
        break
      case 'reload':
        await page.reload({ timeout: loadTimeout })
        break
    }
  }

  async pointAt(x: number, y: number): Promise<string> {
    const page = this.page
    if (!page) return 'default'
    await page.mouse.move(x, y)
    return page.evaluate(
      ([left, top]) => {
        const element = document.elementFromPoint(left, top)
        if (!element) return 'default'
        const { cursor } = getComputedStyle(element)
        if (cursor !== 'auto') return cursor
        if (element.closest('a[href]')) return 'pointer'
        return element.closest('input, textarea') ? 'text' : 'default'
      },
      [x, y] as const,
    )
  }

  async close(): Promise<RecordedVideo | null> {
    const browser = this.browser
    const context = this.context
    const page = this.page
    const tempDir = this.tempDir
    this.browser = null
    this.context = null
    this.page = null
    this.tempDir = null

    const browserVersion = browser ? `Chromium ${browser.version()}` : 'Chromium'
    const finalUrl = (page && !page.isClosed() ? page.url() : '') || this.lastUrl
    // Capture video handle before closing; Playwright flushes the .webm only after page and context close.
    const video = page?.video() ?? null

    try {
      if (page && !page.isClosed()) {
        await page.close().catch(() => undefined)
      }
      if (context) {
        await context.close().catch(() => undefined)
      }
      const videoPath = video ? await video.path().catch(() => null) : null
      return {
        videoPath,
        tempDir,
        finalUrl,
        browserVersion,
        viewport,
      }
    } finally {
      await browser?.close().catch(() => undefined)
    }
  }
}

async function isAllowedNavigation(value: string): Promise<boolean> {
  const url = parseWebUrl(value)
  if (!url) return false
  return isPublicHost(url.hostname)
}

async function isAllowedSubresource(value: string): Promise<boolean> {
  if (isBrowserLocalScheme(value)) return true
  const url = parseWebUrl(value)
  if (!url) return false
  return isPublicHost(url.hostname)
}

async function isPublicHost(rawHostname: string): Promise<boolean> {
  const host = rawHostname.replace(/^\[|\]$/g, '')
  if (isIP(host)) return isPublicIp(host)
  const answers = await lookup(host, { all: true }).catch(() => [])
  return answers.length > 0 && answers.every((answer) => isPublicIp(answer.address))
}
