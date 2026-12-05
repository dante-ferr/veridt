import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query-keys";
import { useOrganizationContextStore } from "@/stores/organization-context-store";

export function useGetRecords(page: number) {
  const organizationId = useOrganizationContextStore(
    (state) => state.organizationId,
  );
  return useQuery({
    ...queryKeys.records.list(organizationId, page),
    placeholderData: keepPreviousData,
    // The copy is updated by events, so unfinished records change on their own.
    refetchInterval: (query) =>
      query.state.data?.items.some(
        (item) => item.status === "queued" || item.status === "in_progress",
      )
        ? 5000
        : false,
  });
}
