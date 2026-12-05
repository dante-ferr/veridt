import { describe, expect, it } from 'vitest'
import { parseCommand } from './command'

describe('parseCommand', () => {
  it('reads valid commands', () => {
    expect(parseCommand('{"type":"press","x":10,"y":20,"count":1}')).toEqual({ type: 'press', x: 10, y: 20, count: 1 })
    expect(parseCommand('{"type":"text","text":"ação"}')).toEqual({ type: 'text', text: 'ação' })
    expect(parseCommand('{"type":"back"}')).toEqual({ type: 'back' })
  })

  it('refuses unknown or out of range input', () => {
    expect(parseCommand('{"type":"press","x":9999,"y":1,"count":1}')).toBeNull()
    expect(parseCommand('{"type":"eval"}')).toBeNull()
    expect(parseCommand('null')).toBeNull()
    expect(parseCommand('not json')).toBeNull()
  })
})
