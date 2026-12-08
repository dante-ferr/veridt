import { useQuery } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query-keys";

type UseGetOrganizationMembersOptions = {
  enabled?: boolean;
};

export function useGetOrganizationMembers({
  enabled = true,
}: UseGetOrganizationMembersOptions = {}) {
  return useQuery({ ...queryKeys.organizations.members, enabled });
}
