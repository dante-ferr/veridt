import { useQuery } from "@tanstack/react-query";
import { useCreditContext } from "@/hooks/credits/use-credit-context";
import { queryKeys } from "@/lib/query-keys";

export function useGetCreditOrders() {
  const { organizationId, resolved, allowed } = useCreditContext();
  return useQuery({
    ...queryKeys.credits.orders(organizationId),
    enabled: resolved && allowed,
  });
}
