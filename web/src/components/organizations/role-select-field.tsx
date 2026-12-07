import * as React from "react";
import { Label } from "@/components/ui/label";
import type { OrganizationRole } from "@/services/organizations";
import { RoleSelect } from "./role-select";

type RoleSelectFieldProps = {
  label: string;
  value: OrganizationRole;
  error?: string;
  onChange: (role: OrganizationRole) => void;
};

function RoleSelectField({
  label,
  value,
  error,
  onChange,
}: RoleSelectFieldProps) {
  const id = React.useId();

  return (
    <div className="flex flex-col gap-1">
      <Label htmlFor={id}>{label}</Label>
      <RoleSelect
        id={id}
        value={value}
        invalid={Boolean(error)}
        onChange={onChange}
      />
      {error ? (
        <p role="alert" className="text-xs leading-4 text-fail">
          {error}
        </p>
      ) : null}
    </div>
  );
}

export { RoleSelectField };
