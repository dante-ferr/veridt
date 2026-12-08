export type PutImmutableObjectInput = {
  objectKey: string
  body: Buffer
  contentType: string
  sha256Hex: string
}

export abstract class EvidenceStorage {
  abstract openReadStream(objectKey: string): Promise<AsyncIterable<Uint8Array> | null>
  abstract putImmutableObject(input: PutImmutableObjectInput): Promise<void>
}
