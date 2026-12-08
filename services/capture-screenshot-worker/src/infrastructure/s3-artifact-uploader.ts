import { PutObjectCommand, S3Client } from '@aws-sdk/client-s3'
import type { ArtifactUploader } from '../application/ports'

export type S3UploaderConfig = {
  endpoint: string
  region: string
  bucket: string
  accessKeyId: string
  secretAccessKey: string
}

export class S3ArtifactUploader implements ArtifactUploader {
  private readonly client: S3Client
  private readonly bucket: string

  constructor(config: S3UploaderConfig) {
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

  async upload(input: { objectKey: string; body: Buffer; contentType: string; sha256Hex: string }): Promise<void> {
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
