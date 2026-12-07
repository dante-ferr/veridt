import { useMutation, useQueryClient } from "@tanstack/react-query";
import { removeMember } from "@/services/organizations";
import { invalidateOrganizations } from "./invalidate-organizations";

export function useRemoveMember() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: removeMember,
    onSuccess: () => invalidateOrganizations(queryClient),
  });
}
