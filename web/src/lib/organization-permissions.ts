import type { OrganizationRole } from "@/services/organizations";

export type OrganizationAction =
  | "manage_members"
  | "buy_credits"
  | "record_evidence"
  | "consult_evidence";

const permissions: Record<OrganizationRole, readonly OrganizationAction[]> = {
  admin: [
    "manage_members",
    "buy_credits",
    "record_evidence",
    "consult_evidence",
  ],
  employee: ["buy_credits", "record_evidence", "consult_evidence"],
  consultant: ["consult_evidence"],
};

export function allowedActions(role: OrganizationRole) {
  return permissions[role];
}

export function can(role: OrganizationRole, action: OrganizationAction) {
  return permissions[role].includes(action);
}

type RoleHolder = {
  id: string;
  role: OrganizationRole;
};

export function soleAdminId(members: readonly RoleHolder[]): string | null {
  const admins = members.filter((member) => member.role === "admin");
  return admins.length === 1 ? admins[0].id : null;
}

export function canUseOrganizationWallet(role: OrganizationRole) {
  return can(role, "buy_credits");
}
