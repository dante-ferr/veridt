import { useMutation, useQueryClient } from "@tanstack/react-query";
import { cancelInvite } from "@/services/organizations";
import { invalidateOrganizations } from "./invalidate-organizations";

export function useCancelInvite() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: cancelInvite,
    onSuccess: () => invalidateOrganizations(queryClient),
  });
}
