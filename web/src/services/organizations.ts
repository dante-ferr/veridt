import {
  acceptMockInvite,
  cancelMockInvite,
  changeMockMemberRole,
  createMockInvite,
  createMockOrganization,
  getMockOrganization,
  listMockInvites,
  listMockMembers,
  previewMockInvite,
  removeMockMember,
  resendMockInvite,
} from "./mocks/organization-mock-backend";

export type OrganizationRole = "admin" | "employee" | "consultant";

export type MyOrganization = {
  id: string;
  name: string;
  role: OrganizationRole;
};

export type OrganizationMember = {
  id: string;
  fullName: string;
  email: string;
  role: OrganizationRole;
  joinedAt: string;
};

export type OrganizationInvite = {
  id: string;
  email: string;
  role: OrganizationRole;
  expiresAt: string;
  expired: boolean;
};

export type NewOrganization = {
  name: string;
};

export type NewMemberRole = {
  memberId: string;
  role: OrganizationRole;
};

export type NewInvite = {
  email: string;
  role: OrganizationRole;
};

export type InvitePreview = {
  organizationName: string;
  role: OrganizationRole;
  expiresAt: string;
};

export type InviteAcceptance = {
  organizationId: string;
  organizationName: string;
  role: OrganizationRole;
};

export async function getMyOrganization(): Promise<MyOrganization | null> {
  return getMockOrganization();
}

export async function createOrganization(
  organization: NewOrganization,
): Promise<MyOrganization> {
  return createMockOrganization(organization);
}

export async function listMembers(): Promise<OrganizationMember[]> {
  return listMockMembers();
}

export async function changeMemberRole(
  change: NewMemberRole,
): Promise<OrganizationMember> {
  return changeMockMemberRole(change);
}

export async function removeMember(memberId: string): Promise<void> {
  return removeMockMember(memberId);
}

export async function listInvites(): Promise<OrganizationInvite[]> {
  return listMockInvites();
}

export async function createInvite(
  invite: NewInvite,
): Promise<OrganizationInvite> {
  return createMockInvite(invite);
}

export async function resendInvite(
  inviteId: string,
): Promise<OrganizationInvite> {
  return resendMockInvite(inviteId);
}

export async function cancelInvite(inviteId: string): Promise<void> {
  return cancelMockInvite(inviteId);
}

export async function previewInvite(token: string): Promise<InvitePreview> {
  return previewMockInvite(token);
}

export async function acceptInvite(token: string): Promise<InviteAcceptance> {
  return acceptMockInvite(token);
}
