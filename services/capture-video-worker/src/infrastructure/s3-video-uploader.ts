import { createReadStream } from 'node:fs'
import { PutObjectCommand, S3Client } from '@aws-sdk/client-s3'
import type { UploadVideoFileInput, VideoFileUploader } from '../application/ports'

export type S3VideoUploaderConfig = {
  endpoint: string
  region: string
  bucket: string
  accessKeyId: string
  secretAccessKey: string
}

export class S3VideoUploader implements VideoFileUploader {
  private readonly client: S3Client
  private readonly bucket: string

  constructor(config: S3VideoUploaderConfig) {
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

  async uploadFile(input: UploadVideoFileInput): Promise<void> {
    const checksumSha256 = Buffer.from(input.sha256Hex, 'hex').toString('base64')
    await this.client.send(
      new PutObjectCommand({
        Bucket: this.bucket,
        Key: input.objectKey,
        Body: createReadStream(input.filePath),
        ContentType: input.contentType,
        ContentLength: input.sizeBytes,
        ChecksumSHA256: checksumSha256,
      }),
    )
  }
}
