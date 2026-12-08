import { HttpException } from '@nestjs/common'
import type { Result } from '../application/result'

export function send<T>(result: Result<T>): T {
  if (!result.ok) throw new HttpException({ error: result.error, message: result.message }, result.status)
  return result.value
}
