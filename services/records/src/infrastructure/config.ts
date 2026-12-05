import type { OrganizationRole } from '../application/membership'

export class Config {
  constructor(
    readonly rabbitUrl: string,
    readonly identityUrl: string,
    readonly serviceToken: string,
    readonly jwksUrl: string,
    readonly issuer: string,
    readonly audience: string,
    readonly fakeOrganizationId: string | undefined,
    readonly fakeOrganizationRole: OrganizationRole,
  ) {}

  static read(): Config {
    return new Config(
      required('RABBIT_URL'),
      required('IDENTITY_URL'),
      required('RECORDS_SERVICE_TOKEN'),
      required('JWKS_URL'),
      process.env.JWT_ISSUER ?? 'veridt-identity',
      process.env.JWT_AUDIENCE ?? 'veridt',
      process.env.FAKE_ORGANIZATION_ID || undefined,
      role(process.env.FAKE_ORGANIZATION_ROLE),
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
