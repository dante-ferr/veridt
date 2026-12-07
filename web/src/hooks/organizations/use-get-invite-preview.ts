import { useQuery } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query-keys";

export function useGetInvitePreview(token: string) {
  return useQuery({
    ...queryKeys.organizations.invitePreview(token),
    enabled: token !== "",
    retry: false,
  });
}
