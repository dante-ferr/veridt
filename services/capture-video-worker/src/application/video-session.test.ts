import { describe, expect, it } from 'vitest'
import { VideoSession } from './video-session'

function setup() {
  const actions: [string, Record<string, string>][] = []
  let closed = false
  const session = new VideoSession(
    { recordId: 'record', accountId: 'account', organizationId: null, url: 'https://example.com', title: 'T' },
    { open: async () => undefined, run: async () => undefined, pointAt: async () => 'pointer', close: async () => (closed = true, null) },
    { publish: async (_owner, action, detail) => void actions.push([action, detail]) },
    60_000,
    () => undefined,
  )
  return { session, actions, isClosed: () => closed }
}

const viewer = { frame: () => undefined, end: () => undefined }

describe('VideoSession', () => {
  it('records typing once and without the content', async () => {
    const { session, actions } = setup()
    await session.run({ type: 'key', key: 's' })
    await session.run({ type: 'key', key: 'e' })
    expect(actions).toEqual([['typed', {}]])
  })

  it('moves the pointer without recording it', async () => {
    const { session, actions } = setup()
    expect(await session.run({ type: 'move', x: 1, y: 1 })).toBe('pointer')
    expect(actions).toEqual([])
  })

  it('accepts one viewer and none after the end', async () => {
    const { session, isClosed } = setup()
    expect(session.connect(viewer)).toBe(true)
    expect(session.connect(viewer)).toBe(false)
    await session.end('disconnected')
    expect(isClosed()).toBe(true)
    expect(session.connect(viewer)).toBe(false)
  })
})
