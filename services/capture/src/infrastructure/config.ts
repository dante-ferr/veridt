export class Config {
  constructor(
    readonly rabbitUrl: string,
    readonly concludeWithoutEvidence: boolean,
    readonly jwksUrl: string,
    readonly issuer: string,
    readonly audience: string,
    readonly identityUrl: string,
    readonly identityServiceToken: string,
    readonly paymentsUrl: string,
    readonly paymentsServiceToken: string,
    readonly s3Endpoint: string,
    readonly s3Region: string,
    readonly s3Bucket: string,
    readonly s3AccessKey: string,
    readonly s3SecretKey: string,
    readonly manifestSigningPem: string,
    readonly manifestSigningKeyId: string,
    readonly queuedTtlMs: number,
    readonly screenshotInProgressTtlMs: number,
    readonly videoInProgressTtlMs: number,
    readonly expiryIntervalMs: number,
  ) {}

  static read(): Config {
    return new Config(
      required('RABBIT_URL'),
      process.env.CONCLUDE_WITHOUT_EVIDENCE === 'true',
      required('JWKS_URL'),
      process.env.JWT_ISSUER ?? 'veridt-identity',
      process.env.JWT_AUDIENCE ?? 'veridt',
      required('IDENTITY_URL'),
      required('IDENTITY_SERVICE_TOKEN'),
      required('PAYMENTS_URL'),
      required('PAYMENTS_SERVICE_TOKEN'),
      required('S3_ENDPOINT'),
      process.env.S3_REGION ?? 'us-east-1',
      required('S3_BUCKET'),
      required('S3_ACCESS_KEY'),
      required('S3_SECRET_KEY'),
      pem('MANIFEST_SIGNING_PRIVATE_KEY_PEM_B64'),
      process.env.MANIFEST_SIGNING_KEY_ID ?? 'capture-manifest-ed25519',
      positiveInt('CAPTURE_QUEUED_TTL_MS', 5 * 60_000),
      positiveInt('CAPTURE_SCREENSHOT_IN_PROGRESS_TTL_MS', 10 * 60_000),
      positiveInt('CAPTURE_VIDEO_IN_PROGRESS_TTL_MS', 60 * 60_000),
      positiveInt('CAPTURE_EXPIRY_INTERVAL_MS', 30_000),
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

function pem(name: string): string {
  const value = Buffer.from(required(name), 'base64').toString('utf8')
  if (!value.includes('BEGIN PRIVATE KEY')) {
    console.error(JSON.stringify({ msg: 'invalid_config', key: name }))
    process.exit(1)
  }
  return value
}

function positiveInt(name: string, fallback: number): number {
  const raw = process.env[name]
  if (!raw) return fallback
  const parsed = Number(raw)
  return Number.isFinite(parsed) && parsed > 0 ? Math.floor(parsed) : fallback
}
