import { lookup } from 'node:dns/promises'
import { chromium, type Browser, type Page } from 'playwright'
import type { Frame, RemoteBrowser } from '../application/ports'
import { viewport, type Command } from '../domain/command'
import { isPublicIp, parseWebUrl } from '../domain/url-policy'

const loadTimeout = 30_000

export class PlaywrightBrowser implements RemoteBrowser {
  private browser: Browser | null = null
  private page: Page | null = null

  async open(url: string, onFrame: (frame: Frame) => void): Promise<void> {
    if (!(await isAllowed(url))) throw new Error('blocked_url')
    this.browser = await chromium.launch()
    const context = await this.browser.newContext({ viewport })
    // Not the full isolation of ADR-001: redirects and rebinding need the network block.
    await context.route('**/*', async (route) => {
      if (await isAllowed(route.request().url())) await route.continue()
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
          await page.goto(target, { timeout: loadTimeout })
        })
        .catch(() => undefined)
    })
    const cdp = await context.newCDPSession(page)
    cdp.on('Page.screencastFrame', ({ data, sessionId }) => {
      onFrame({ data, url: page.url() })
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
        if (await isAllowed(command.url)) await page.goto(command.url, { timeout: loadTimeout })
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

  async close(): Promise<void> {
    await this.browser?.close()
  }
}

async function isAllowed(value: string): Promise<boolean> {
  const url = parseWebUrl(value)
  if (!url) return /^(data|blob|about):/.test(value)
  const host = url.hostname.replace(/^\[|\]$/g, '')
  const answers = await lookup(host, { all: true }).catch(() => [])
  return answers.length > 0 && answers.every((answer) => isPublicIp(answer.address))
}
