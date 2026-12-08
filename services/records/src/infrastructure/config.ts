export class Config {
  constructor(
    readonly rabbitUrl: string,
    readonly identityUrl: string,
    readonly serviceToken: string,
    readonly jwksUrl: string,
    readonly issuer: string,
    readonly audience: string,
    readonly identityServiceToken: string,
  ) {}

  static read(): Config {
    return new Config(
      required('RABBIT_URL'),
      required('IDENTITY_URL'),
      required('RECORDS_SERVICE_TOKEN'),
      required('JWKS_URL'),
      process.env.JWT_ISSUER ?? 'veridt-identity',
      process.env.JWT_AUDIENCE ?? 'veridt',
      required('IDENTITY_SERVICE_TOKEN'),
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
