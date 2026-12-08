import { GetObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3'
import { EvidenceStorage, type PutImmutableObjectInput } from '../application/evidence-storage'

export type S3StorageConfig = {
  endpoint: string
  region: string
  bucket: string
  accessKeyId: string
  secretAccessKey: string
}

export class S3EvidenceStorage extends EvidenceStorage {
  private readonly client: S3Client
  private readonly bucket: string

  constructor(config: S3StorageConfig) {
    super()
    this.bucket = config.bucket
    this.client = new S3Client({
      endpoint: config.endpoint,
      region: config.region,
      forcePathStyle: true,
      credentials: {
        accessKeyId: config.accessKeyId,
        secretAccessKey: config.secretAccessKey,
      },
    })
  }

  async openReadStream(objectKey: string): Promise<AsyncIterable<Uint8Array> | null> {
    try {
      const response = await this.client.send(new GetObjectCommand({ Bucket: this.bucket, Key: objectKey }))
      if (!response.Body) return null
      return response.Body as AsyncIterable<Uint8Array>
    } catch (error: unknown) {
      if (isNotFoundError(error)) return null
      throw error
    }
  }

  async putImmutableObject(input: PutImmutableObjectInput): Promise<void> {
    const checksumSha256 = Buffer.from(input.sha256Hex, 'hex').toString('base64')
    await this.client.send(
      new PutObjectCommand({
        Bucket: this.bucket,
        Key: input.objectKey,
        Body: input.body,
        ContentType: input.contentType,
        ChecksumSHA256: checksumSha256,
      }),
    )
  }
}

function isNotFoundError(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false
  const candidate = error as { name?: string; $metadata?: { httpStatusCode?: number } }
  return (
    candidate.name === 'NoSuchKey' ||
    candidate.name === 'NotFound' ||
    candidate.$metadata?.httpStatusCode === 404
  )
}
