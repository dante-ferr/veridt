import { useQuery } from "@tanstack/react-query";
import { useCreditContext } from "@/hooks/credits/use-credit-context";
import { useSessionStore } from "@/stores/session-store";
import { queryKeys } from "@/lib/query-keys";

export function useGetCreditBalance() {
  const authenticated = useSessionStore(
    (state) => state.status === "authenticated",
  );
  const { organizationId, resolved, allowed } = useCreditContext();
  return useQuery({
    ...queryKeys.credits.balance(organizationId),
    enabled: authenticated && resolved && allowed,
  });
}
