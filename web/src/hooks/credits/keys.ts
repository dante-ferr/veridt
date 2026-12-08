import { createQueryKeys } from "@lukemorales/query-key-factory";
import { getBalance, listOrders, listPackages } from "@/services/credits";

const personalContext = "personal";

export const creditKeys = createQueryKeys("credits", {
  packages: { queryKey: null, queryFn: listPackages },
  orders: (organizationId: string | null) => ({
    queryKey: [organizationId ?? personalContext],
    queryFn: listOrders,
  }),
  balance: (organizationId: string | null) => ({
    queryKey: [organizationId ?? personalContext],
    queryFn: getBalance,
  }),
});
