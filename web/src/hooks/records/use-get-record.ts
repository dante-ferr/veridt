import { useQuery } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query-keys";
import { useOrganizationContextStore } from "@/stores/organization-context-store";

export function useGetRecord(id: string) {
  const organizationId = useOrganizationContextStore(
    (state) => state.organizationId,
  );
  return useQuery({
    ...queryKeys.records.detail(organizationId, id),
    refetchInterval: (query) => {
      const status = query.state.data?.status;
      return status === "queued" || status === "in_progress" ? 5000 : false;
    },
  });
}
