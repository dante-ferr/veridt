import { canUseOrganizationWallet } from "@/lib/organization-permissions";
import { useGetMyOrganization } from "@/hooks/organizations/use-get-my-organization";
import { useOrganizationContextStore } from "@/stores/organization-context-store";

type CreditContext = {
  organizationId: string | null;
  organizationName: string | null;
  isOrganization: boolean;
  resolved: boolean;
  allowed: boolean;
};

export function useCreditContext(): CreditContext {
  const organizationId = useOrganizationContextStore(
    (state) => state.organizationId,
  );
  const membership = useGetMyOrganization();
  if (!organizationId) {
    return {
      organizationId: null,
      organizationName: null,
      isOrganization: false,
      resolved: true,
      allowed: true,
    };
  }
  const organization =
    membership.data?.id === organizationId ? membership.data : null;
  return {
    organizationId,
    organizationName: organization?.name ?? null,
    isOrganization: true,
    resolved: !membership.isPending,
    allowed: organization ? canUseOrganizationWallet(organization.role) : false,
  };
}
