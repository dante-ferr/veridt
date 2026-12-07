import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useCreditContext } from "@/hooks/credits/use-credit-context";
import { createOrder, type NewCreditOrder } from "@/services/credits";
import { createOrganizationOrder } from "@/services/organization-credits";
import { queryKeys } from "@/lib/query-keys";

export function useBuyCredits() {
  const queryClient = useQueryClient();
  const { organizationId } = useCreditContext();

  async function buyForOrganization(
    organization: string,
    { packageId, billing }: NewCreditOrder,
  ) {
    const [packages, me] = await Promise.all([
      queryClient.ensureQueryData(queryKeys.credits.packages),
      queryClient.ensureQueryData(queryKeys.session.me),
    ]);
    const creditPackage = packages.find((item) => item.id === packageId);
    if (!creditPackage) throw new Error("unknown_package");
    return createOrganizationOrder({
      organizationId: organization,
      buyerName: me.fullName,
      packageName: creditPackage.name,
      creditCount: creditPackage.creditCount,
      pricePerCreditCents: creditPackage.pricePerCreditCents,
      totalCents: creditPackage.totalCents,
      billing,
    });
  }

  return useMutation({
    mutationFn: (order: NewCreditOrder) =>
      organizationId
        ? buyForOrganization(organizationId, order)
        : createOrder(order),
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
