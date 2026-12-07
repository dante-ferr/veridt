import type { CreditOrder } from "@/services/credits";

export type MockOrganizationOrder = CreditOrder & { buyerName: string };

type MockWallet = {
  balance: number;
  orders: MockOrganizationOrder[];
};

const storageKey = "veridt.mock.organization-credits";

function readAll(): Record<string, MockWallet> {
  try {
    return JSON.parse(localStorage.getItem(storageKey) ?? "{}");
  } catch {
    return {};
  }
}

export function readWallet(organizationId: string): MockWallet {
  return readAll()[organizationId] ?? { balance: 0, orders: [] };
}

export function appendOrder(
  organizationId: string,
  order: MockOrganizationOrder,
): void {
  const all = readAll();
  const wallet = all[organizationId] ?? { balance: 0, orders: [] };
  all[organizationId] = {
    balance: wallet.balance + order.creditCount,
    orders: [order, ...wallet.orders],
  };
  localStorage.setItem(storageKey, JSON.stringify(all));
}
