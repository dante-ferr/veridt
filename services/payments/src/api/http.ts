import {
  ArgumentsHost,
  Body,
  Catch,
  Controller,
  ExceptionFilter,
  Get,
  Headers,
  HttpCode,
  HttpException,
  Param,
  Post,
  ServiceUnavailableException,
} from '@nestjs/common'
import { remoteJwks } from '@veridt/auth'
import { z, ZodError } from 'zod'
import type { Result } from '../application/result'
import { GetCreditBalance } from '../application/get-credit-balance'
import { RecordCreditOrder } from '../application/record-credit-order'
import { ResolveWalletOwner } from '../application/resolve-wallet-owner'
import { GetCreditOrder, ListCreditOrders, ListCreditPackages } from '../application/use-cases'
import type { Billing } from '../domain/catalog'
import { CaptureEventConsumer } from '../infrastructure/capture-event-consumer'
import { Config } from '../infrastructure/config'
import { PrismaService } from '../infrastructure/prisma.service'
import { accessFrom } from './access'
import { walletOwnerFrom } from './wallet-owner'

const billingBody = z.object({
  fullName: z.string(),
  email: z.string(),
  phone: z.string(),
  cpf: z.string(),
  postalCode: z.string(),
  street: z.string(),
  number: z.string(),
  complement: z.string().optional().default(''),
  district: z.string(),
  city: z.string(),
  state: z.string(),
})

const orderBody = z.object({
  packageId: z.string().uuid(),
  billing: billingBody,
})

function send<T>(result: Result<T>): T {
  if (!result.ok) throw new HttpException({ error: result.error, message: result.message }, result.status)
  return result.value
}

@Catch()
export class HttpErrorFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse<{ status: (code: number) => { json: (body: unknown) => void } }>()
    if (exception instanceof ZodError) {
      response.status(400).json({ error: 'invalid_input', message: 'Check the form fields.' })
      return
    }
    if (exception instanceof HttpException) {
      const body = exception.getResponse()
      response.status(exception.getStatus()).json(typeof body === 'string' ? { error: 'request_failed', message: body } : body)
      return
    }
    console.log(JSON.stringify({ msg: 'internal_error', type: exception instanceof Error ? exception.name : 'error' }))
    response.status(500).json({ error: 'internal_error', message: 'The operation could not be completed.' })
  }
}

@Controller('health')
export class HealthController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly consumer: CaptureEventConsumer,
  ) {}

  @Get()
  health() {
    return { status: 'ok' }
  }

  // Ready: the database answers and the capture events are being consumed (ADR-005).
  @Get('ready')
  async ready() {
    const database = await this.prisma.$queryRaw`SELECT 1`.then(
      () => true,
      () => false,
    )
    const broker = this.consumer.consuming
    if (!database || !broker) throw new ServiceUnavailableException({ status: 'unavailable', database, broker })
    return { status: 'ok' }
  }
}

@Controller('credit-packages')
export class PackagesController {
  private jwks: ReturnType<typeof remoteJwks> | null = null

  constructor(
    private readonly listPackages: ListCreditPackages,
    private readonly config: Config,
  ) {}

  @Get()
  async list(@Headers('authorization') authorization: string | undefined) {
    await accessFrom(authorization, this.keys(), this.config)
    return { items: await this.listPackages.execute() }
  }

  private keys(): ReturnType<typeof remoteJwks> {
    this.jwks ??= remoteJwks(this.config.jwksUrl)
    return this.jwks
  }
}

@Controller('credits')
export class BalanceController {
  private jwks: ReturnType<typeof remoteJwks> | null = null

  constructor(
    private readonly getBalance: GetCreditBalance,
    private readonly resolveOwner: ResolveWalletOwner,
    private readonly config: Config,
  ) {}

  @Get('balance')
  async balance(
    @Headers('authorization') authorization: string | undefined,
    @Headers('x-org-id') organizationId: string | undefined,
  ) {
    const access = await accessFrom(authorization, this.keys(), this.config)
    const owner = await walletOwnerFrom(this.resolveOwner, { accountId: access.sub, authorization, organizationId })
    return this.getBalance.execute({ owner })
  }

  private keys(): ReturnType<typeof remoteJwks> {
    this.jwks ??= remoteJwks(this.config.jwksUrl)
    return this.jwks
  }
}

@Controller('credit-orders')
export class OrdersController {
  private jwks: ReturnType<typeof remoteJwks> | null = null

  constructor(
    private readonly recordOrder: RecordCreditOrder,
    private readonly listOrders: ListCreditOrders,
    private readonly getOrder: GetCreditOrder,
    private readonly resolveOwner: ResolveWalletOwner,
    private readonly config: Config,
  ) {}

  @Get()
  async list(
    @Headers('authorization') authorization: string | undefined,
    @Headers('x-org-id') organizationId: string | undefined,
  ) {
    const { owner } = await this.contextOf(authorization, organizationId)
    return { items: await this.listOrders.execute({ owner }) }
  }

  @Post()
  @HttpCode(201)
  async create(
    @Headers('authorization') authorization: string | undefined,
    @Headers('x-org-id') organizationId: string | undefined,
    @Body() body: unknown,
  ) {
    const { accountId, owner } = await this.contextOf(authorization, organizationId)
    const input = orderBody.parse(body)
    return this.recordOrder.execute({
      owner,
      buyerId: accountId,
      packageId: input.packageId,
      billing: normalizeBilling(input.billing),
    }, new Date()).then(send)
  }

  @Get(':id')
  async show(
    @Headers('authorization') authorization: string | undefined,
    @Headers('x-org-id') organizationId: string | undefined,
    @Param('id') id: string,
  ) {
    const { owner } = await this.contextOf(authorization, organizationId)
    return this.getOrder.execute({ owner, id }).then(send)
  }

  private async contextOf(authorization: string | undefined, organizationId: string | undefined) {
    const access = await accessFrom(authorization, this.keys(), this.config)
    const owner = await walletOwnerFrom(this.resolveOwner, { accountId: access.sub, authorization, organizationId })
    return { accountId: access.sub, owner }
  }

  private keys(): ReturnType<typeof remoteJwks> {
    this.jwks ??= remoteJwks(this.config.jwksUrl)
    return this.jwks
  }
}

function normalizeBilling(input: z.infer<typeof billingBody>): Billing {
  return {
    fullName: input.fullName.trim(),
    email: input.email.trim().toLowerCase(),
    phone: input.phone.replace(/\D/g, ''),
    cpf: input.cpf.replace(/\D/g, ''),
    postalCode: input.postalCode.replace(/\D/g, ''),
    street: input.street.trim(),
    number: input.number.trim(),
    complement: input.complement.trim(),
    district: input.district.trim(),
    city: input.city.trim(),
    state: input.state.trim().toUpperCase(),
  }
}
