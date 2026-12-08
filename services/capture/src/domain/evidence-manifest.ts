import { createHash } from 'node:crypto'
import type { RecordKind } from '@veridt/events'

export const MANIFEST_SCHEMA_VERSION = 1 as const
export const MANIFEST_CANONICALIZATION = 'sorted-keys-json-utf8-v1' as const

export type EvidenceArtifactKind = 'screenshot' | 'video' | 'html' | 'metadata'

export type ManifestArtifact = {
  id: string
  kind: EvidenceArtifactKind
  filename: string
  mimeType: string
  objectKey: string
  sha256: string
  sizeBytes: number
}

export type TlsCertificateMetadata = {
  subject?: string | null
  issuer?: string | null
  validFrom?: string | null
  validTo?: string | null
  fingerprint256?: string | null
}

export type TechnicalMetadata = {
  serverIp?: string | null
  dnsResolution?: string[]
  tlsCertificate?: TlsCertificateMetadata | null
  httpStatus?: number | null
  httpHeaders?: Record<string, string>
  finalUrl?: string | null
  browserVersion?: string | null
  viewport?: { width: number; height: number } | null
  htmlArtifactKey?: string | null
  htmlSha256?: string | null
}

export type EvidenceManifestDocument = {
  version: typeof MANIFEST_SCHEMA_VERSION
  recordId: string
  title: string
  url: string
  kind: RecordKind
  authorId: string
  organizationId: string | null
  startedAt: string
  finishedAt: string
  sealedAt: string
  technicalMetadata: TechnicalMetadata
  artifacts: ManifestArtifact[]
}

export type BuildManifestInput = {
  recordId: string
  title: string
  url: string
  kind: RecordKind
  authorId: string
  organizationId: string | null
  startedAt: Date
  finishedAt: Date
  sealedAt: Date
  technicalMetadata: TechnicalMetadata
  artifacts: ManifestArtifact[]
}

export type CanonicalManifest = {
  document: EvidenceManifestDocument
  canonicalJson: string
  canonicalBytes: Buffer
  manifestSha256: string
}

export type SignedManifestEnvelope = {
  formatVersion: typeof MANIFEST_SCHEMA_VERSION
  canonicalization: typeof MANIFEST_CANONICALIZATION
  hashAlgorithm: 'SHA-256'
  signatureAlgorithm: 'Ed25519'
  keyId: string
  signedAt: string
  manifestSha256: string
  signature: string
  manifest: EvidenceManifestDocument
}

export function sha256Hex(content: Uint8Array | string): string {
  return createHash('sha256').update(content).digest('hex')
}

export function manifestObjectKey(recordId: string): string {
  return `records/${recordId}/manifest.json`
}

// Deterministic JSON serialization with code-unit sorted keys and no whitespace
// so external verifiers can reproduce the exact bytes hashed and signed.
export function canonicalizeJson(value: unknown): string {
  if (value === null || typeof value !== 'object') {
    return JSON.stringify(value)
  }
  if (Array.isArray(value)) {
    return `[${value.map((item) => (item === undefined ? 'null' : canonicalizeJson(item))).join(',')}]`
  }
  const entries = Object.entries(value as Record<string, unknown>)
    .filter(([, entryValue]) => entryValue !== undefined)
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
  const serialized = entries.map(([key, entryValue]) => `${JSON.stringify(key)}:${canonicalizeJson(entryValue)}`)
  return `{${serialized.join(',')}}`
}

export function buildEvidenceManifest(input: BuildManifestInput): CanonicalManifest {
  const sortedArtifacts = [...input.artifacts]
    .map((artifact) => ({ ...artifact, sha256: artifact.sha256.toLowerCase() }))
    .sort((a, b) => compareCodeUnits(a.objectKey, b.objectKey) || compareCodeUnits(a.id, b.id))

  const document: EvidenceManifestDocument = {
    version: MANIFEST_SCHEMA_VERSION,
    recordId: input.recordId,
    title: input.title,
    url: input.url,
    kind: input.kind,
    authorId: input.authorId,
    organizationId: input.organizationId,
    startedAt: input.startedAt.toISOString(),
    finishedAt: input.finishedAt.toISOString(),
    sealedAt: input.sealedAt.toISOString(),
    technicalMetadata: input.technicalMetadata,
    artifacts: sortedArtifacts,
  }

  const canonicalJson = canonicalizeJson(document)
  const canonicalBytes = Buffer.from(canonicalJson, 'utf8')
  const manifestSha256 = sha256Hex(canonicalBytes)

  return { document, canonicalJson, canonicalBytes, manifestSha256 }
}

function compareCodeUnits(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0
}
