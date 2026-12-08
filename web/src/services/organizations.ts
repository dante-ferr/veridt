import axios, { isAxiosError, type AxiosRequestConfig } from "axios";
import { http } from "@/lib/http";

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

// Rotas de organização são da conta (/me): não enviam X-Org-Id.
const accountScoped: AxiosRequestConfig = {
  transformRequest: [
    (data, headers) => {
      headers.delete("X-Org-Id");
      return data;
    },
    ...(Array.isArray(axios.defaults.transformRequest)
      ? axios.defaults.transformRequest
      : []),
  ],
};

export async function getMyOrganization(): Promise<MyOrganization | null> {
  try {
    const { data } = await http.get<MyOrganization>(
      "/organizations/me",
      accountScoped,
    );
    return data;
  } catch (error) {
    if (
      isAxiosError(error) &&
      error.response?.status === 404 &&
      error.response.data?.error === "not_member"
    ) {
      return null;
    }
    throw error;
  }
}

export async function createOrganization(
  organization: NewOrganization,
): Promise<MyOrganization> {
  const { data } = await http.post<MyOrganization>(
    "/organizations",
    organization,
    accountScoped,
  );
  return data;
}

export async function listMembers(): Promise<OrganizationMember[]> {
  const { data } = await http.get<OrganizationMember[]>(
    "/organizations/me/members",
    accountScoped,
  );
  return data;
}

export async function changeMemberRole({
  memberId,
  role,
}: NewMemberRole): Promise<OrganizationMember> {
  const { data } = await http.patch<OrganizationMember>(
    `/organizations/me/members/${encodeURIComponent(memberId)}`,
    { role },
    accountScoped,
  );
  return data;
}

export async function removeMember(memberId: string): Promise<void> {
  await http.delete(
    `/organizations/me/members/${encodeURIComponent(memberId)}`,
    accountScoped,
  );
}

export async function listInvites(): Promise<OrganizationInvite[]> {
  const { data } = await http.get<OrganizationInvite[]>(
    "/organizations/me/invites",
    accountScoped,
  );
  return data;
}

export async function createInvite(
  invite: NewInvite,
): Promise<OrganizationInvite> {
  const { data } = await http.post<OrganizationInvite>(
    "/organizations/me/invites",
    invite,
    accountScoped,
  );
  return data;
}

export async function resendInvite(
  inviteId: string,
): Promise<OrganizationInvite> {
  const { data } = await http.post<OrganizationInvite>(
    `/organizations/me/invites/${encodeURIComponent(inviteId)}/resend`,
    undefined,
    accountScoped,
  );
  return data;
}

export async function cancelInvite(inviteId: string): Promise<void> {
  await http.delete(
    `/organizations/me/invites/${encodeURIComponent(inviteId)}`,
    accountScoped,
  );
}

export async function previewInvite(token: string): Promise<InvitePreview> {
  const { data } = await http.get<InvitePreview>("/invites/preview", {
    ...accountScoped,
    params: { token },
  });
  return data;
}

export async function acceptInvite(token: string): Promise<InviteAcceptance> {
  const { data } = await http.post<InviteAcceptance>(
    "/invites/accept",
    { token },
    accountScoped,
  );
  return data;
}
