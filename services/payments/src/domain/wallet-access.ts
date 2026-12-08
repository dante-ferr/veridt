// Organization roles allowed to use the organization wallet (ADR-012, ADR-013).
// A role absent from the table is denied.
const organizationWalletByRole: Record<string, boolean> = {
  admin: true,
  employee: true,
  consultant: false,
}

export function mayUseOrganizationWallet(role: string): boolean {
  return organizationWalletByRole[role] ?? false
}
