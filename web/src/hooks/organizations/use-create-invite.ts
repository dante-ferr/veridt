import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createInvite } from "@/services/organizations";
import { invalidateOrganizations } from "./invalidate-organizations";

export function useCreateInvite() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createInvite,
    onSuccess: () => invalidateOrganizations(queryClient),
  });
}
