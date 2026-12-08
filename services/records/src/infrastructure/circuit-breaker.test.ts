import { describe, expect, it } from 'vitest'
import { CircuitBreaker } from './circuit-breaker'

describe('CircuitBreaker', () => {
  it('opens after the threshold and closes again after a success', async () => {
    let time = 0
    const breaker = new CircuitBreaker(2, 100, () => time)
    const fail = () => Promise.reject(new Error('down'))
    await expect(breaker.run(fail)).rejects.toThrow('down')
    await expect(breaker.run(fail)).rejects.toThrow('down')
    await expect(breaker.run(async () => 1)).rejects.toThrow('circuit_open')
    time = 100
    await expect(breaker.run(async () => 1)).resolves.toBe(1)
    await expect(breaker.run(fail)).rejects.toThrow('down')
    await expect(breaker.run(async () => 2)).resolves.toBe(2)
  })
})
