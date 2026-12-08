import { useMutation, useQueryClient } from "@tanstack/react-query";
import { resendInvite } from "@/services/organizations";
import { invalidateOrganizations } from "./invalidate-organizations";

export function useResendInvite() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: resendInvite,
    onSuccess: () => invalidateOrganizations(queryClient),
  });
}
