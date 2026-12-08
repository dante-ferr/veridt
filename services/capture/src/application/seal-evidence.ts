import { createHash } from 'node:crypto'
import type { RecordKind } from '@veridt/events'
import {
  MANIFEST_CANONICALIZATION,
  MANIFEST_SCHEMA_VERSION,
  buildEvidenceManifest,
  manifestObjectKey,
  sha256Hex,
  type EvidenceArtifactKind,
  type ManifestArtifact,
  type SignedManifestEnvelope,
  type TechnicalMetadata,
} from '../domain/evidence-manifest'
import type { EvidenceRepository } from './evidence-repository'
import type { EvidenceStorage } from './evidence-storage'
import type { ManifestSigner } from './manifest-signer'

export type ClaimedEvidenceArtifact = {
  id: string
  kind: EvidenceArtifactKind
  filename: string
  mimeType: string
  objectKey: string
  expectedSha256: string
  expectedSizeBytes?: number
}

export type SealEvidenceInput = {
  recordId: string
  title: string
  url: string
  kind: RecordKind
  authorId: string
  organizationId: string | null
  startedAt: Date
  finishedAt: Date
  technicalMetadata: TechnicalMetadata
  artifacts: ClaimedEvidenceArtifact[]
}

export type SealEvidenceSuccess = {
  ok: true
  manifestKey: string
  manifestSha256: string
  signature: string
  keyId: string
  signedAt: Date
  artifactCount: number
}

export type SealEvidenceFailure =
  | { ok: false; error: 'empty_artifacts' }
  | { ok: false; error: 'artifact_not_found'; objectKey: string }
  | { ok: false; error: 'hash_mismatch'; objectKey: string; expectedSha256: string; actualSha256: string }
  | { ok: false; error: 'size_mismatch'; objectKey: string; expectedSizeBytes: number; actualSizeBytes: number }

export type SealEvidenceResult = SealEvidenceSuccess | SealEvidenceFailure

export class SealEvidence {
  constructor(
    private readonly storage: EvidenceStorage,
    private readonly signer: ManifestSigner,
    private readonly repository: EvidenceRepository,
    private readonly clock: () => Date = () => new Date(),
  ) {}

  async execute(input: SealEvidenceInput): Promise<SealEvidenceResult> {
    if (input.artifacts.length === 0) {
      return { ok: false, error: 'empty_artifacts' }
    }

    const verifiedArtifacts: ManifestArtifact[] = []
    for (const artifact of input.artifacts) {
      const stream = await this.storage.openReadStream(artifact.objectKey)
      if (!stream) {
        return { ok: false, error: 'artifact_not_found', objectKey: artifact.objectKey }
      }

      const { sha256, sizeBytes } = await hashStream(stream)
      const expectedSha256 = artifact.expectedSha256.toLowerCase()
      if (sha256 !== expectedSha256) {
        return { ok: false, error: 'hash_mismatch', objectKey: artifact.objectKey, expectedSha256, actualSha256: sha256 }
      }
      if (artifact.expectedSizeBytes !== undefined && sizeBytes !== artifact.expectedSizeBytes) {
        return {
          ok: false,
          error: 'size_mismatch',
          objectKey: artifact.objectKey,
          expectedSizeBytes: artifact.expectedSizeBytes,
          actualSizeBytes: sizeBytes,
        }
      }

      verifiedArtifacts.push({
        id: artifact.id,
        kind: artifact.kind,
        filename: artifact.filename,
        mimeType: artifact.mimeType,
        objectKey: artifact.objectKey,
        sha256,
        sizeBytes,
      })
    }

    const sealedAt = this.clock()
    const canonical = buildEvidenceManifest({
      recordId: input.recordId,
      title: input.title,
      url: input.url,
      kind: input.kind,
      authorId: input.authorId,
      organizationId: input.organizationId,
      startedAt: input.startedAt,
      finishedAt: input.finishedAt,
      sealedAt,
      technicalMetadata: input.technicalMetadata,
      artifacts: verifiedArtifacts,
    })

    const signed = await this.signer.sign(canonical.canonicalBytes)
    const envelope: SignedManifestEnvelope = {
      formatVersion: MANIFEST_SCHEMA_VERSION,
      canonicalization: MANIFEST_CANONICALIZATION,
      hashAlgorithm: 'SHA-256',
      signatureAlgorithm: signed.algorithm,
      keyId: signed.keyId,
      signedAt: sealedAt.toISOString(),
      manifestSha256: canonical.manifestSha256,
      signature: signed.signature,
      manifest: canonical.document,
    }

    const manifestKey = manifestObjectKey(input.recordId)
    const envelopeBody = Buffer.from(JSON.stringify(envelope, null, 2), 'utf8')
    await this.storage.putImmutableObject({
      objectKey: manifestKey,
      body: envelopeBody,
      contentType: 'application/json',
      sha256Hex: sha256Hex(envelopeBody),
    })

    await this.repository.saveSealedEvidence({
      recordId: input.recordId,
      artifacts: canonical.document.artifacts,
      manifest: {
        recordId: input.recordId,
        version: MANIFEST_SCHEMA_VERSION,
        objectKey: manifestKey,
        manifestSha256: canonical.manifestSha256,
        signature: signed.signature,
        keyId: signed.keyId,
        signedAt: sealedAt,
        artifactCount: canonical.document.artifacts.length,
      },
    })

    return {
      ok: true,
      manifestKey,
      manifestSha256: canonical.manifestSha256,
      signature: signed.signature,
      keyId: signed.keyId,
      signedAt: sealedAt,
      artifactCount: canonical.document.artifacts.length,
    }
  }
}

async function hashStream(stream: AsyncIterable<Uint8Array>): Promise<{ sha256: string; sizeBytes: number }> {
  const hash = createHash('sha256')
  let sizeBytes = 0
  for await (const chunk of stream) {
    hash.update(chunk)
    sizeBytes += chunk.byteLength
  }
  return { sha256: hash.digest('hex'), sizeBytes }
}
