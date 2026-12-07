import { useMutation, useQueryClient } from "@tanstack/react-query";
import { simulateMockRole } from "@/services/mocks/organization-mock-dev-tools";
import { invalidateOrganizations } from "./invalidate-organizations";

export function useSimulateRole() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: simulateMockRole,
    onSuccess: () => invalidateOrganizations(queryClient),
  });
}
