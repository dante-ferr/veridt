export class Config {
  constructor(
    readonly jwksUrl: string,
    readonly issuer: string,
    readonly audience: string,
    readonly identityUrl: string,
    readonly identityServiceToken: string,
    readonly paymentsUrl: string,
    readonly paymentsServiceToken: string,
  ) {}

  static read(): Config {
    return new Config(
      required('JWKS_URL'),
      process.env.JWT_ISSUER ?? 'veridt-identity',
      process.env.JWT_AUDIENCE ?? 'veridt',
      required('IDENTITY_URL'),
      required('IDENTITY_SERVICE_TOKEN'),
      required('PAYMENTS_URL'),
      required('PAYMENTS_SERVICE_TOKEN'),
    )
  }
}

function required(name: string): string {
  const value = process.env[name]
  if (!value) {
    console.error(JSON.stringify({ msg: 'missing_config', key: name }))
    process.exit(1)
  }
  return value
}
