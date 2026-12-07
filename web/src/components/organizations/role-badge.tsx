import { Badge } from "@/components/ui/badge";
import type { OrganizationRole } from "@/services/organizations";
import { roleLabels } from "./organization-roles";

type RoleBadgeProps = {
  role: OrganizationRole;
};

function RoleBadge({ role }: RoleBadgeProps) {
  return <Badge>{roleLabels[role]}</Badge>;
}

export { RoleBadge };
