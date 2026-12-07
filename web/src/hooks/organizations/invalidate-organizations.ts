import type { QueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query-keys";

export function invalidateOrganizations(queryClient: QueryClient) {
  return queryClient.invalidateQueries({
    queryKey: queryKeys.organizations._def,
  });
}
