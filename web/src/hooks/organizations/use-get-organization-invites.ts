import { useQuery } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query-keys";

type UseGetOrganizationInvitesOptions = {
  enabled?: boolean;
};

export function useGetOrganizationInvites({
  enabled = true,
}: UseGetOrganizationInvitesOptions = {}) {
  return useQuery({ ...queryKeys.organizations.invites, enabled });
}
