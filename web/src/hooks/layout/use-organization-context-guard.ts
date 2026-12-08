import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useGetMyOrganization } from "@/hooks/organizations/use-get-my-organization";
import { toApiError } from "@/lib/api-error";
import { queryKeys } from "@/lib/query-keys";
import { useOrganizationContextStore } from "@/stores/organization-context-store";

interface OrganizationContextGuardParams {
  creditError: unknown;
}

export function useOrganizationContextGuard({
  creditError,
}: OrganizationContextGuardParams): boolean {
  const queryClient = useQueryClient();
  const organizationId = useOrganizationContextStore(
    (state) => state.organizationId,
  );
  const membershipLost = useOrganizationContextStore(
    (state) => state.membershipLost,
  );
  const leaveLostOrganization = useOrganizationContextStore(
    (state) => state.leaveLostOrganization,
  );
  const membership = useGetMyOrganization();

  const lostMembership =
    organizationId !== null &&
    ((membership.isSuccess && membership.data?.id !== organizationId) ||
      (creditError !== null && toApiError(creditError).code === "not_member"));

  useEffect(() => {
    if (!lostMembership) return;
    leaveLostOrganization();
    queryClient.removeQueries({ queryKey: queryKeys.credits._def });
  }, [lostMembership, leaveLostOrganization, queryClient]);

  return membershipLost && !membership.data;
}
