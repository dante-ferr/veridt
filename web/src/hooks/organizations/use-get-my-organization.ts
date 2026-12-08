import { useQuery } from "@tanstack/react-query";
import { useSessionStore } from "@/stores/session-store";
import { queryKeys } from "@/lib/query-keys";

export function useGetMyOrganization() {
  const authenticated = useSessionStore(
    (state) => state.status === "authenticated",
  );
  return useQuery({ ...queryKeys.organizations.me, enabled: authenticated });
}
