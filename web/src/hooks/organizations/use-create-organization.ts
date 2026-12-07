import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createOrganization } from "@/services/organizations";
import { invalidateOrganizations } from "./invalidate-organizations";

export function useCreateOrganization() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createOrganization,
    onSuccess: () => invalidateOrganizations(queryClient),
  });
}
