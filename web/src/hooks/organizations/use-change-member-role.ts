import { useMutation, useQueryClient } from "@tanstack/react-query";
import { changeMemberRole } from "@/services/organizations";
import { invalidateOrganizations } from "./invalidate-organizations";

export function useChangeMemberRole() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: changeMemberRole,
    onSuccess: () => invalidateOrganizations(queryClient),
  });
}
