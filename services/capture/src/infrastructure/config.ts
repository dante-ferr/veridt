import type { OrganizationRole } from '../application/membership'

export class Config {
  constructor(
    readonly jwksUrl: string,
    readonly issuer: string,
    readonly audience: string,
    readonly fakeOrganizationId: string | undefined,
    readonly fakeOrganizationRole: OrganizationRole,
    readonly paymentsUrl: string,
    readonly paymentsServiceToken: string,
  ) {}

  static read(): Config {
    return new Config(
      required('JWKS_URL'),
      process.env.JWT_ISSUER ?? 'veridt-identity',
      process.env.JWT_AUDIENCE ?? 'veridt',
      process.env.FAKE_ORGANIZATION_ID || undefined,
      role(process.env.FAKE_ORGANIZATION_ROLE),
      required('PAYMENTS_URL'),
      required('PAYMENTS_SERVICE_TOKEN'),
    )
  }
}

function role(value: string | undefined): OrganizationRole {
  return value === 'admin' || value === 'employee' ? value : 'consultant'
}

function required(name: string): string {
  const value = process.env[name]
  if (!value) {
    console.error(JSON.stringify({ msg: 'missing_config', key: name }))
    process.exit(1)
  }
  return value
}
