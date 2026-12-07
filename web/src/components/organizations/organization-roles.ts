import type { OrganizationAction } from "@/lib/organization-permissions";
import type { OrganizationRole } from "@/services/organizations";

export const organizationRoles: readonly OrganizationRole[] = [
  "admin",
  "employee",
  "consultant",
];

export const roleLabels: Record<OrganizationRole, string> = {
  admin: "Admin",
  employee: "Funcionário",
  consultant: "Consultor",
};

export const actionLabels: Record<OrganizationAction, string> = {
  manage_members: "Gerenciar membros, convites e papéis",
  buy_credits: "Comprar créditos para a organização",
  record_evidence: "Gravar evidências usando a carteira da organização",
  consult_evidence: "Consultar e baixar evidências do acervo comum",
};

export function isOrganizationRole(value: string): value is OrganizationRole {
  return organizationRoles.some((role) => role === value);
}
