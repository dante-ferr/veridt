import { allowedActions } from "@/lib/organization-permissions";
import type { OrganizationRole } from "@/services/organizations";
import { actionLabels } from "./organization-roles";

type RoleCapabilitiesProps = {
  role: OrganizationRole;
};

function RoleCapabilities({ role }: RoleCapabilitiesProps) {
  return (
    <ul className="flex list-disc flex-col gap-1 pl-5 text-[15px] leading-[22px] text-ink marker:text-seal">
      {allowedActions(role).map((action) => (
        <li key={action}>{actionLabels[action]}</li>
      ))}
    </ul>
  );
}

export { RoleCapabilities };
