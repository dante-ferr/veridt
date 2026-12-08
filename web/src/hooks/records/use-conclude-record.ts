import { useMutation, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query-keys";
import { concludeRecord } from "@/services/records";

export function useConcludeRecord() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: concludeRecord,
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: queryKeys.records._def }),
  });
}
