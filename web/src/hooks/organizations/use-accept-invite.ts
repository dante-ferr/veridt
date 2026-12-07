import { useMutation, useQueryClient } from "@tanstack/react-query";
import { acceptInvite } from "@/services/organizations";
import { invalidateOrganizations } from "./invalidate-organizations";

export function useAcceptInvite() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: acceptInvite,
    onSuccess: () => invalidateOrganizations(queryClient),
  });
}
