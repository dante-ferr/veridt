export class Config {
  constructor(
    readonly databaseUrl: string,
    readonly rabbitUrl: string,
    readonly identityUrl: string,
    readonly serviceToken: string,
    readonly smtpHost: string,
    readonly smtpPort: number,
    readonly smtpFrom: string,
    readonly webOrigin: string,
    readonly jwksUrl: string,
    readonly issuer: string,
    readonly audience: string,
  ) {}

  static read(): Config {
    return new Config(
      required('DATABASE_URL'),
      required('RABBIT_URL'),
      required('IDENTITY_URL'),
      required('NOTIFICATION_SERVICE_TOKEN'),
      process.env.SMTP_HOST ?? 'mailpit',
      Number(process.env.SMTP_PORT ?? '1025'),
      process.env.SMTP_FROM ?? 'Veridt <no-reply@localhost>',
      required('PUBLIC_WEB_ORIGIN'),
      required('JWKS_URL'),
      process.env.JWT_ISSUER ?? 'veridt-identity',
      process.env.JWT_AUDIENCE ?? 'veridt',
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
