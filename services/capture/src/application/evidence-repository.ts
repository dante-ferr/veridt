import type { ManifestArtifact } from '../domain/evidence-manifest'

export type StoredEvidenceManifest = {
  recordId: string
  version: number
  objectKey: string
  manifestSha256: string
  signature: string
  keyId: string
  signedAt: Date
  artifactCount: number
}

export type SaveSealedEvidenceInput = {
  recordId: string
  artifacts: ManifestArtifact[]
  manifest: StoredEvidenceManifest
}

export abstract class EvidenceRepository {
  abstract saveSealedEvidence(input: SaveSealedEvidenceInput): Promise<void>
  abstract findManifest(recordId: string): Promise<StoredEvidenceManifest | null>
  abstract findArtifacts(recordId: string): Promise<ManifestArtifact[]>
}
