import { DevToolsCard } from "@/components/organizations/dev-tools-card";
import { useGenerateInviteLink } from "@/hooks/organizations/use-generate-invite-link";
import { useGetOrganizationInvites } from "@/hooks/organizations/use-get-organization-invites";
import { useSimulateRemoval } from "@/hooks/organizations/use-simulate-removal";
import { useSimulateRole } from "@/hooks/organizations/use-simulate-role";
import type { OrganizationRole } from "@/services/organizations";

type OrganizationDevToolsProps = {
  role: OrganizationRole;
};

export function OrganizationDevTools({ role }: OrganizationDevToolsProps) {
  const invites = useGetOrganizationInvites({ enabled: role === "admin" });
  const simulateRole = useSimulateRole();
  const simulateRemoval = useSimulateRemoval();
  const generateLink = useGenerateInviteLink();

  return (
    <DevToolsCard
      role={role}
      invites={invites.data ?? []}
      busy={simulateRole.isPending || simulateRemoval.isPending}
      onSimulateRole={(next) => simulateRole.mutate(next)}
      onSimulateRemoval={() => simulateRemoval.mutate()}
      onGenerateLink={generateLink.mutateAsync}
    />
  );
}
