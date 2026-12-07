import { useMutation, useQueryClient } from "@tanstack/react-query";
import { simulateMockRemoval } from "@/services/mocks/organization-mock-dev-tools";
import { invalidateOrganizations } from "./invalidate-organizations";

export function useSimulateRemoval() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: simulateMockRemoval,
    onSuccess: () => invalidateOrganizations(queryClient),
  });
}
