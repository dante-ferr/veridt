import { useMutation, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query-keys";
import { cancelRecord } from "@/services/records";

export function useCancelRecord() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: cancelRecord,
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: queryKeys.records._def }),
  });
}
