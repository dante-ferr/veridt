import { describe, expect, it } from 'vitest'
import { buildEvidenceManifest, canonicalizeJson, sha256Hex, type ManifestArtifact } from './evidence-manifest'

const baseTime = {
  startedAt: new Date('2026-12-08T15:00:00.000Z'),
  finishedAt: new Date('2026-12-08T15:00:12.000Z'),
  sealedAt: new Date('2026-12-08T15:00:13.000Z'),
}

const artifactA: ManifestArtifact = {
  id: 'art-a',
  kind: 'screenshot',
  filename: 'capture.png',
  mimeType: 'image/png',
  objectKey: 'records/rec-1/capture.png',
  sha256: sha256Hex('png-bytes'),
  sizeBytes: 9,
}

const artifactB: ManifestArtifact = {
  id: 'art-b',
  kind: 'html',
  filename: 'page.html',
  mimeType: 'text/html',
  objectKey: 'records/rec-1/page.html',
  sha256: sha256Hex('<html></html>'),
  sizeBytes: 13,
}

describe('evidence-manifest', () => {
  it('produces identical canonical JSON and SHA-256 regardless of object key or artifact order', () => {
    const first = buildEvidenceManifest({
      recordId: 'rec-1',
      title: 'Evidence',
      url: 'https://example.com/',
      kind: 'screenshot',
      authorId: 'user-1',
      organizationId: 'org-1',
      ...baseTime,
      technicalMetadata: {
        browserVersion: 'Chromium 131',
        serverIp: '93.184.216.34',
        httpHeaders: { 'x-b': '2', 'x-a': '1' },
      },
      artifacts: [artifactB, artifactA],
    })

    const second = buildEvidenceManifest({
      recordId: 'rec-1',
      title: 'Evidence',
      url: 'https://example.com/',
      kind: 'screenshot',
      authorId: 'user-1',
      organizationId: 'org-1',
      ...baseTime,
      technicalMetadata: {
        httpHeaders: { 'x-a': '1', 'x-b': '2' },
        serverIp: '93.184.216.34',
        browserVersion: 'Chromium 131',
      },
      artifacts: [artifactA, artifactB],
    })

    expect(first.canonicalJson).toBe(second.canonicalJson)
    expect(first.manifestSha256).toBe(second.manifestSha256)
    expect(first.manifestSha256).toMatch(/^[0-9a-f]{64}$/)
    expect(first.document.artifacts.map((a) => a.objectKey)).toEqual([
      'records/rec-1/capture.png',
      'records/rec-1/page.html',
    ])
  })

  it('preserves authorId and organizationId in both personal and organizational contexts', () => {
    const personal = buildEvidenceManifest({
      recordId: 'rec-personal',
      title: 'Personal capture',
      url: 'https://example.com/',
      kind: 'screenshot',
      authorId: 'user-1',
      organizationId: null,
      ...baseTime,
      technicalMetadata: {},
      artifacts: [artifactA],
    })

    const organizational = buildEvidenceManifest({
      recordId: 'rec-org',
      title: 'Org capture',
      url: 'https://example.com/',
      kind: 'navigation_video',
      authorId: 'user-1',
      organizationId: 'org-42',
      ...baseTime,
      technicalMetadata: {},
      artifacts: [artifactA],
    })

    expect(personal.document.authorId).toBe('user-1')
    expect(personal.document.organizationId).toBeNull()
    expect(organizational.document.authorId).toBe('user-1')
    expect(organizational.document.organizationId).toBe('org-42')
  })

  it('changes manifestSha256 when a single byte changes', () => {
    const original = buildEvidenceManifest({
      recordId: 'rec-1',
      title: 'Original',
      url: 'https://example.com/',
      kind: 'screenshot',
      authorId: 'user-1',
      organizationId: null,
      ...baseTime,
      technicalMetadata: {},
      artifacts: [artifactA],
    })

    const tampered = buildEvidenceManifest({
      recordId: 'rec-1',
      title: 'OriginaL',
      url: 'https://example.com/',
      kind: 'screenshot',
      authorId: 'user-1',
      organizationId: null,
      ...baseTime,
      technicalMetadata: {},
      artifacts: [artifactA],
    })

    expect(original.manifestSha256).not.toBe(tampered.manifestSha256)
    expect(canonicalizeJson({ b: 2, a: 1, c: undefined })).toBe('{"a":1,"b":2}')
  })
})
