import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useCreditContext } from "@/hooks/credits/use-credit-context";
import { createOrder } from "@/services/credits";
import { queryKeys } from "@/lib/query-keys";

export function useBuyCredits() {
  const queryClient = useQueryClient();
  const { organizationId } = useCreditContext();

  return useMutation({
    mutationFn: createOrder,
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: queryKeys.credits.orders(organizationId).queryKey,
        }),
        queryClient.invalidateQueries({
          queryKey: queryKeys.credits.balance(organizationId).queryKey,
        }),
      ]);
    },
  });
}
