import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { OrganizationRole } from "@/services/organizations";
import {
  isOrganizationRole,
  organizationRoles,
  roleLabels,
} from "./organization-roles";

type RoleSelectProps = {
  id?: string;
  value: OrganizationRole;
  disabled?: boolean;
  invalid?: boolean;
  ariaLabel?: string;
  onChange: (role: OrganizationRole) => void;
};

function RoleSelect({
  id,
  value,
  disabled,
  invalid,
  ariaLabel,
  onChange,
}: RoleSelectProps) {
  return (
    <Select
      value={value}
      disabled={disabled}
      onValueChange={(next) => {
        if (isOrganizationRole(next)) onChange(next);
      }}
    >
      <SelectTrigger
        id={id}
        aria-label={ariaLabel}
        aria-invalid={invalid || undefined}
        className="min-w-[160px]"
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {organizationRoles.map((role) => (
          <SelectItem key={role} value={role}>
            {roleLabels[role]}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

export { RoleSelect };
