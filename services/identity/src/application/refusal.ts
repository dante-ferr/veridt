import { ok, type Result } from './result'

// Thrown inside a transaction to roll it back and surface a failed Result.
class Refusal extends Error {
  constructor(readonly failure: Result<never>) {
    super('refusal')
  }
}

export function refuse(failure: Result<never>): never {
  throw new Refusal(failure)
}

export function orRefuse<T>(result: Result<T>): T {
  if (!result.ok) throw new Refusal(result)
  return result.value
}

export async function attempt<T>(work: () => Promise<T>): Promise<Result<T>> {
  try {
    return ok(await work())
  } catch (error) {
    if (error instanceof Refusal) return error.failure
    throw error
  }
}
