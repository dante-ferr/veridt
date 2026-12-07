import type { Billing, CreditBalance } from "@/services/credits";
import {
  appendOrder,
  readWallet,
  type MockOrganizationOrder,
} from "@/services/mocks/organization-credits-mock-store";

export type OrganizationCreditOrder = MockOrganizationOrder;

export type NewOrganizationCreditOrder = {
  organizationId: string;
  buyerName: string;
  packageName: string;
  creditCount: number;
  pricePerCreditCents: number;
  totalCents: number;
  billing: Billing;
};

const delayMs = 300;

function delay(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, delayMs));
}

export async function getOrganizationBalance(
  organizationId: string,
): Promise<CreditBalance> {
  await delay();
  return { available: readWallet(organizationId).balance };
}

export async function listOrganizationOrders(
  organizationId: string,
): Promise<OrganizationCreditOrder[]> {
  await delay();
  return readWallet(organizationId).orders;
}

export async function createOrganizationOrder({
  organizationId,
  buyerName,
  packageName,
  creditCount,
  pricePerCreditCents,
  totalCents,
  billing,
}: NewOrganizationCreditOrder): Promise<OrganizationCreditOrder> {
  await delay();
  const order: OrganizationCreditOrder = {
    id: crypto.randomUUID(),
    packageName,
    creditCount,
    pricePerCreditCents,
    totalCents,
    state: "billing_recorded",
    billing,
    createdAt: new Date().toISOString(),
    buyerName,
  };
  appendOrder(organizationId, order);
  return order;
}
