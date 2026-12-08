import { createPublicKey, generateKeyPairSync, verify as cryptoVerify } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import {
  canonicalizeJson,
  sha256Hex,
  type ManifestArtifact,
  type SignedManifestEnvelope,
} from '../domain/evidence-manifest'
import { Ed25519ManifestSigner } from '../infrastructure/ed25519-manifest-signer'
import type { EvidenceRepository, SaveSealedEvidenceInput, StoredEvidenceManifest } from './evidence-repository'
import type { EvidenceStorage, PutImmutableObjectInput } from './evidence-storage'
import { SealEvidence } from './seal-evidence'

function createInMemorySetup() {
  const objects = new Map<string, { body: Buffer; contentType: string; sha256Hex: string }>()
  const persistedManifests = new Map<string, StoredEvidenceManifest>()
  const persistedArtifacts = new Map<string, ManifestArtifact[]>()

  const storage: EvidenceStorage = {
    async openReadStream(objectKey: string): Promise<AsyncIterable<Uint8Array> | null> {
      const entry = objects.get(objectKey)
      if (!entry) return null
      return (async function* () {
        yield entry.body
      })()
    },
    async putImmutableObject(input: PutImmutableObjectInput): Promise<void> {
      objects.set(input.objectKey, {
        body: Buffer.from(input.body),
        contentType: input.contentType,
        sha256Hex: input.sha256Hex,
      })
    },
  }

  const repository: EvidenceRepository = {
    async saveSealedEvidence(input: SaveSealedEvidenceInput): Promise<void> {
      persistedManifests.set(input.recordId, input.manifest)
      persistedArtifacts.set(input.recordId, input.artifacts)
    },
    async findManifest(recordId: string): Promise<StoredEvidenceManifest | null> {
      return persistedManifests.get(recordId) ?? null
    },
    async findArtifacts(recordId: string): Promise<ManifestArtifact[]> {
      return persistedArtifacts.get(recordId) ?? []
    },
  }

  const { privateKey } = generateKeyPairSync('ed25519')
  const privatePem = privateKey.export({ type: 'pkcs8', format: 'pem' }).toString()
  const signer = new Ed25519ManifestSigner(privatePem, 'capture-test-ed25519')
  const fixedNow = new Date('2026-12-08T18:30:00.000Z')
  const sealEvidence = new SealEvidence(storage, signer, repository, () => fixedNow)

  return { objects, persistedManifests, persistedArtifacts, signer, sealEvidence, fixedNow }
}

describe('SealEvidence', () => {
  it('verifies artifact hashes, signs canonical manifest with Ed25519, writes to storage, and persists metadata', async () => {
    const { objects, persistedManifests, persistedArtifacts, signer, sealEvidence, fixedNow } = createInMemorySetup()
    const screenshotBytes = Buffer.from('fake-png-binary-content')
    const htmlBytes = Buffer.from('<!doctype html><html><body>proof</body></html>')

    objects.set('records/rec-1/screenshot.png', {
      body: screenshotBytes,
      contentType: 'image/png',
      sha256Hex: sha256Hex(screenshotBytes),
    })
    objects.set('records/rec-1/page.html', {
      body: htmlBytes,
      contentType: 'text/html',
      sha256Hex: sha256Hex(htmlBytes),
    })

    const result = await sealEvidence.execute({
      recordId: 'rec-1',
      title: 'Homepage snapshot',
      url: 'https://example.com/',
      kind: 'screenshot',
      authorId: 'author-123',
      organizationId: 'org-456',
      startedAt: new Date('2026-12-08T18:29:50.000Z'),
      finishedAt: new Date('2026-12-08T18:29:59.000Z'),
      technicalMetadata: {
        serverIp: '93.184.216.34',
        dnsResolution: ['93.184.216.34'],
        httpStatus: 200,
        browserVersion: 'Chromium 131',
      },
      artifacts: [
        {
          id: 'art-1',
          kind: 'screenshot',
          filename: 'screenshot.png',
          mimeType: 'image/png',
          objectKey: 'records/rec-1/screenshot.png',
          expectedSha256: sha256Hex(screenshotBytes),
          expectedSizeBytes: screenshotBytes.byteLength,
        },
        {
          id: 'art-2',
          kind: 'html',
          filename: 'page.html',
          mimeType: 'text/html',
          objectKey: 'records/rec-1/page.html',
          expectedSha256: sha256Hex(htmlBytes),
          expectedSizeBytes: htmlBytes.byteLength,
        },
      ],
    })

    expect(result.ok).toBe(true)
    if (!result.ok) throw new Error(result.error)

    expect(result.manifestKey).toBe('records/rec-1/manifest.json')
    expect(result.manifestSha256).toMatch(/^[0-9a-f]{64}$/)
    expect(result.keyId).toBe('capture-test-ed25519')
    expect(result.signedAt).toEqual(fixedNow)
    expect(result.artifactCount).toBe(2)

    const storedObject = objects.get(result.manifestKey)
    expect(storedObject).toBeDefined()
    const envelope = JSON.parse(storedObject!.body.toString('utf8')) as SignedManifestEnvelope
    expect(envelope.manifest.authorId).toBe('author-123')
    expect(envelope.manifest.organizationId).toBe('org-456')
    expect(envelope.manifestSha256).toBe(result.manifestSha256)
    expect(envelope.signatureAlgorithm).toBe('Ed25519')
    expect(envelope.keyId).toBe('capture-test-ed25519')

    // External verification using only the public JWKS and the stored manifest.json.
    const { keys } = await signer.jwks()
    expect(keys).toHaveLength(1)
    const publicKey = createPublicKey({ key: keys[0]!, format: 'jwk' })
    const canonicalBytes = Buffer.from(canonicalizeJson(envelope.manifest), 'utf8')
    expect(sha256Hex(canonicalBytes)).toBe(envelope.manifestSha256)
    expect(cryptoVerify(null, canonicalBytes, publicKey, Buffer.from(envelope.signature, 'base64url'))).toBe(true)

    // Altering a single byte in the manifest breaks Ed25519 verification.
    const tamperedBytes = Buffer.from(canonicalBytes)
    tamperedBytes[0] = tamperedBytes[0]! ^ 0x01
    expect(cryptoVerify(null, tamperedBytes, publicKey, Buffer.from(envelope.signature, 'base64url'))).toBe(false)

    expect(persistedManifests.get('rec-1')?.manifestSha256).toBe(result.manifestSha256)
    expect(persistedArtifacts.get('rec-1')).toHaveLength(2)
  })

  it('rejects tampered artifact when recalculated SHA-256 does not match and writes nothing', async () => {
    const { objects, persistedManifests, sealEvidence } = createInMemorySetup()
    const actualBytes = Buffer.from('tampered-image-bytes')
    const claimedSha256 = sha256Hex('original-image-bytes')

    objects.set('records/rec-2/screenshot.png', {
      body: actualBytes,
      contentType: 'image/png',
      sha256Hex: sha256Hex(actualBytes),
    })

    const result = await sealEvidence.execute({
      recordId: 'rec-2',
      title: 'Tampered',
      url: 'https://example.com/',
      kind: 'screenshot',
      authorId: 'author-1',
      organizationId: null,
      startedAt: new Date('2026-12-08T18:29:50.000Z'),
      finishedAt: new Date('2026-12-08T18:29:59.000Z'),
      technicalMetadata: {},
      artifacts: [
        {
          id: 'art-1',
          kind: 'screenshot',
          filename: 'screenshot.png',
          mimeType: 'image/png',
          objectKey: 'records/rec-2/screenshot.png',
          expectedSha256: claimedSha256,
        },
      ],
    })

    expect(result).toEqual({
      ok: false,
      error: 'hash_mismatch',
      objectKey: 'records/rec-2/screenshot.png',
      expectedSha256: claimedSha256,
      actualSha256: sha256Hex(actualBytes),
    })
    expect(objects.has('records/rec-2/manifest.json')).toBe(false)
    expect(persistedManifests.size).toBe(0)
  })

  it('rejects missing artifacts and empty artifact lists', async () => {
    const { sealEvidence } = createInMemorySetup()

    const empty = await sealEvidence.execute({
      recordId: 'rec-3',
      title: 'Empty',
      url: 'https://example.com/',
      kind: 'screenshot',
      authorId: 'author-1',
      organizationId: null,
      startedAt: new Date('2026-12-08T18:29:50.000Z'),
      finishedAt: new Date('2026-12-08T18:29:59.000Z'),
      technicalMetadata: {},
      artifacts: [],
    })
    expect(empty).toEqual({ ok: false, error: 'empty_artifacts' })

    const missing = await sealEvidence.execute({
      recordId: 'rec-4',
      title: 'Missing',
      url: 'https://example.com/',
      kind: 'screenshot',
      authorId: 'author-1',
      organizationId: null,
      startedAt: new Date('2026-12-08T18:29:50.000Z'),
      finishedAt: new Date('2026-12-08T18:29:59.000Z'),
      technicalMetadata: {},
      artifacts: [
        {
          id: 'art-1',
          kind: 'screenshot',
          filename: 'screenshot.png',
          mimeType: 'image/png',
          objectKey: 'records/rec-4/screenshot.png',
          expectedSha256: sha256Hex('anything'),
        },
      ],
    })
    expect(missing).toEqual({
      ok: false,
      error: 'artifact_not_found',
      objectKey: 'records/rec-4/screenshot.png',
    })
  })
})
