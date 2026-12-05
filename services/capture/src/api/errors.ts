import { ArgumentsHost, Catch, ExceptionFilter, HttpException } from '@nestjs/common'

export function httpError(status: number, error: string, message: string): HttpException {
  return new HttpException({ error, message }, status)
}

export function notImplemented(): never {
  throw httpError(501, 'not_implemented', 'This operation is not available yet.')
}

@Catch()
export class HttpErrorFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse<{ status: (code: number) => { json: (body: unknown) => void } }>()
    if (exception instanceof HttpException) {
      const body = exception.getResponse()
      response.status(exception.getStatus()).json(typeof body === 'string' ? { error: 'request_failed', message: body } : body)
      return
    }
    console.log(JSON.stringify({ msg: 'internal_error', type: exception instanceof Error ? exception.name : 'error' }))
    response.status(500).json({ error: 'internal_error', message: 'The operation could not be completed.' })
  }
}
