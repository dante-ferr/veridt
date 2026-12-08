import { Injectable } from '@nestjs/common'
import {
  EvidenceRepository,
  type SaveSealedEvidenceInput,
  type StoredEvidenceManifest,
} from '../application/evidence-repository'
import type { EvidenceArtifactKind, ManifestArtifact } from '../domain/evidence-manifest'
import { PrismaService } from './prisma.service'

@Injectable()
export class PrismaEvidenceRepository extends EvidenceRepository {
  constructor(private readonly prisma: PrismaService) {
    super()
  }

  async saveSealedEvidence(input: SaveSealedEvidenceInput): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      await tx.evidenceArtifact.createMany({
        data: input.artifacts.map((artifact) => ({
          id: artifact.id,
          recordId: input.recordId,
          kind: artifact.kind,
          filename: artifact.filename,
          mimeType: artifact.mimeType,
          objectKey: artifact.objectKey,
          sha256: artifact.sha256,
          sizeBytes: BigInt(artifact.sizeBytes),
        })),
      })
      await tx.evidenceManifest.create({
        data: {
          recordId: input.manifest.recordId,
          version: input.manifest.version,
          objectKey: input.manifest.objectKey,
          manifestSha256: input.manifest.manifestSha256,
          signature: input.manifest.signature,
          keyId: input.manifest.keyId,
          signedAt: input.manifest.signedAt,
          artifactCount: input.manifest.artifactCount,
        },
      })
    })
  }

  async findManifest(recordId: string): Promise<StoredEvidenceManifest | null> {
    const row = await this.prisma.evidenceManifest.findUnique({ where: { recordId } })
    return row
  }

  async findArtifacts(recordId: string): Promise<ManifestArtifact[]> {
    const rows = await this.prisma.evidenceArtifact.findMany({
      where: { recordId },
      orderBy: [{ objectKey: 'asc' }, { id: 'asc' }],
    })
    return rows.map((row) => ({
      id: row.id,
      kind: row.kind as EvidenceArtifactKind,
      filename: row.filename,
      mimeType: row.mimeType,
      objectKey: row.objectKey,
      sha256: row.sha256,
      sizeBytes: Number(row.sizeBytes),
    }))
  }
}
