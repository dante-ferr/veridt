import { describe, expect, it } from 'vitest'
import { canTransition, initialStatus } from './record'

describe('record status', () => {
  it('queues only screenshots', () => {
    expect(initialStatus('screenshot')).toBe('queued')
    expect(initialStatus('navigation_video')).toBe('in_progress')
  })

  it('never leaves a final status', () => {
    expect(canTransition('failed', 'in_progress')).toBe(false)
    expect(canTransition('queued', 'completed')).toBe(false)
    expect(canTransition('in_progress', 'completed')).toBe(true)
  })
})
