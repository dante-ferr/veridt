import * as React from "react";
import { Card } from "@/components/ui/card";
import { Heading } from "@/components/ui/heading";
import { Text } from "@/components/ui/text";
import type { OrganizationRole } from "@/services/organizations";
import { RoleBadge } from "./role-badge";
import { RoleCapabilities } from "./role-capabilities";

type OrganizationSummaryCardProps = {
  name: string;
  role: OrganizationRole;
  children?: React.ReactNode;
};

function OrganizationSummaryCard({
  name,
  role,
  children,
}: OrganizationSummaryCardProps) {
  return (
    <Card>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Heading>{name}</Heading>
        <RoleBadge role={role} />
      </div>
      <Text muted>Com o seu papel nesta organização, você pode:</Text>
      <RoleCapabilities role={role} />
      {children}
    </Card>
  );
}

export { OrganizationSummaryCard };
