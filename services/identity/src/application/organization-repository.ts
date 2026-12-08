export abstract class OrganizationRepository {
  abstract create(input: { id: string; name: string; createdBy: string; createdAt: Date }): Promise<void>
  abstract find(input: { id: string }): Promise<{ id: string; name: string } | null>
  // Serializes membership and invite changes of one organization until the surrounding transaction ends.
  abstract lock(input: { id: string }): Promise<boolean>
}
