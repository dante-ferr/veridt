import { useQuery } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query-keys";
import { useOrganizationContextStore } from "@/stores/organization-context-store";

export function useGetCapture(id: string | null, enabled = true) {
  const organizationId = useOrganizationContextStore(
    (state) => state.organizationId,
  );
  return useQuery({
    ...queryKeys.records.capture(organizationId, id ?? ""),
    enabled: Boolean(id) && enabled,
    refetchInterval: (query) => {
      const status = query.state.data?.status;
      return !status || status === "queued" || status === "in_progress"
        ? 1500
        : false;
    },
  });
}
