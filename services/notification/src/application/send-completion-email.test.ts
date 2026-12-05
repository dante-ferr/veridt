import { describe, expect, it } from 'vitest'
import type { CaptureCompletedEvent } from '@veridt/events'
import type { OutboundEmail } from '../domain/message'
import { SendCompletionEmail } from './send-completion-email'

const event: CaptureCompletedEvent = {
  type: 'CaptureCompleted',
  version: 1,
  id: 'event',
  occurredAt: '2026-12-05T12:00:00.000Z',
  data: {
    recordId: 'record',
    authorId: 'account',
    organizationId: null,
    title: 'Title',
    url: 'https://example.com/',
    kind: 'navigation_video',
    finishedAt: '2026-12-05T12:00:00.000Z',
    manifestHash: 'b'.repeat(64),
  },
}

function setup(contact: { fullName: string; email: string } | null) {
  const sent: OutboundEmail[] = []
  const useCase = new SendCompletionEmail(
    { contactOf: async () => contact },
    { send: async (message) => sent.push(message) },
    'http://localhost:5173',
  )
  return { sent, useCase }
}

describe('SendCompletionEmail', () => {
  it('sends the manifest hash to the author', async () => {
    const { sent, useCase } = setup({ fullName: 'Author', email: 'author@example.test' })
    expect(await useCase.execute(event)).toBe('sent')
    expect(sent[0]?.to).toBe('author@example.test')
    expect(sent[0]?.text).toContain(event.data.manifestHash)
    expect(sent[0]?.text).toContain('Vídeo de navegação')
  })

  it('escapes user text in the HTML', async () => {
    const { sent, useCase } = setup({ fullName: 'Author', email: 'author@example.test' })
    await useCase.execute({ ...event, data: { ...event.data, title: '<img src=x>' } })
    expect(sent[0]?.html).toContain('&lt;img src=x&gt;')
    expect(sent[0]?.html).not.toContain('<img')
  })

  it('sends nothing without an account', async () => {
    const { sent, useCase } = setup(null)
    expect(await useCase.execute(event)).toBe('no_account')
    expect(sent).toHaveLength(0)
  })
})
