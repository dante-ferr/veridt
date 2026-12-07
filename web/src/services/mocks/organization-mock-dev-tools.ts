import type { OrganizationRole } from "@/services/organizations";
import { mockApiError } from "./mock-api-error";
import { loadOrganizationMockContext } from "./organization-mock-context";
import { writeOrganizationMockState } from "./organization-mock-store";

export async function simulateMockRole(role: OrganizationRole): Promise<void> {
  const { me, state } = await loadOrganizationMockContext();
  if (!state.members.some((member) => member.id === me.id)) {
    throw mockApiError(403, "not_member");
  }
  writeOrganizationMockState({
    ...state,
    members: state.members.map((member) =>
      member.id === me.id ? { ...member, role } : member,
    ),
  });
}

export async function simulateMockRemoval(): Promise<void> {
  const { me, state } = await loadOrganizationMockContext();
  writeOrganizationMockState({
    ...state,
    members: state.members.filter((member) => member.id !== me.id),
  });
}

export async function generateMockInviteLink(
  inviteId: string,
): Promise<string> {
  const { state } = await loadOrganizationMockContext();
  const invite = state.invites.find((item) => item.id === inviteId);
  if (!invite) throw mockApiError(404, "not_found");
  return `${window.location.origin}/invites/accept?token=${invite.token}`;
}
