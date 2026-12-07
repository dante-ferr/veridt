import { LeaveOrganizationAction } from "@/components/organizations/leave-organization-action";
import { OrganizationSummaryCard } from "@/components/organizations/organization-summary-card";
import { useGetOrganizationMembers } from "@/hooks/organizations/use-get-organization-members";
import { useRemoveMember } from "@/hooks/organizations/use-remove-member";
import { errorMessage } from "@/lib/api-error";
import { soleAdminId } from "@/lib/organization-permissions";
import type { OrganizationRole } from "@/services/organizations";

type MemberViewProps = {
  name: string;
  role: OrganizationRole;
  currentUserId: string;
};

export function MemberView({ name, role, currentUserId }: MemberViewProps) {
  const isAdmin = role === "admin";
  const members = useGetOrganizationMembers({ enabled: isAdmin });
  const leave = useRemoveMember();
  const lastAdmin = isAdmin && soleAdminId(members.data ?? []) === currentUserId;

  return (
    <OrganizationSummaryCard name={name} role={role}>
      <LeaveOrganizationAction
        organizationName={name}
        lastAdmin={lastAdmin}
        busy={leave.isPending || (isAdmin && members.isPending)}
        errorText={leave.isError ? errorMessage(leave.error) : undefined}
        onLeave={() => leave.mutate(currentUserId)}
      />
    </OrganizationSummaryCard>
  );
}
