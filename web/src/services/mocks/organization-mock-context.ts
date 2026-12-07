import { getMe, type Me } from "@/services/session";
import { simulateLatency } from "./mock-latency";
import {
  readOrganizationMockState,
  type OrganizationMockState,
} from "./organization-mock-store";

export type OrganizationMockContext = {
  me: Me;
  state: OrganizationMockState;
};

export async function loadOrganizationMockContext(): Promise<OrganizationMockContext> {
  await simulateLatency();
  const me = await getMe();
  return { me, state: readOrganizationMockState(me.id) };
}
