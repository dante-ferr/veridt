import { createQueryKeys } from "@lukemorales/query-key-factory";
import { getBalance, listOrders, listPackages } from "@/services/credits";
import {
  getOrganizationBalance,
  listOrganizationOrders,
} from "@/services/organization-credits";

const personalContext = "personal";

export const creditKeys = createQueryKeys("credits", {
  packages: { queryKey: null, queryFn: listPackages },
  orders: (organizationId: string | null) => ({
    queryKey: [organizationId ?? personalContext],
    queryFn: () =>
      organizationId ? listOrganizationOrders(organizationId) : listOrders(),
  }),
  balance: (organizationId: string | null) => ({
    queryKey: [organizationId ?? personalContext],
    queryFn: () =>
      organizationId ? getOrganizationBalance(organizationId) : getBalance(),
  }),
});
