import { useMutation, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query-keys";
import { startRecord } from "@/services/records";

export function useStartRecord() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: startRecord,
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.records._def }),
        queryClient.invalidateQueries({
          queryKey: queryKeys.credits.balance._def,
        }),
      ]),
  });
}
