import type {
  InviteAcceptance,
  InvitePreview,
  MyOrganization,
  NewInvite,
  NewMemberRole,
  NewOrganization,
  OrganizationInvite,
  OrganizationMember,
  OrganizationRole,
} from "@/services/organizations";
import { mockApiError } from "./mock-api-error";
import {
  loadOrganizationMockContext,
  type OrganizationMockContext,
} from "./organization-mock-context";
import {
  writeOrganizationMockState,
  type OrganizationMockState,
  type StoredInvite,
} from "./organization-mock-store";

const inviteValidityDays = 7;
const demoTokenPrefix = "demo";
const wrongAccountTokenPrefix = "wrong";
const unknownAccountEmailMarker = "semconta";
const roles: OrganizationRole[] = ["admin", "employee", "consultant"];

type ResolvedInvite = {
  organizationName: string;
  role: OrganizationRole;
  expiresAt: string;
  stored: StoredInvite | null;
};

function newId(): string {
  return crypto.randomUUID();
}

function newToken(): string {
  return crypto.randomUUID().replaceAll("-", "");
}

function inviteExpiration(): string {
  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + inviteValidityDays);
  return expiresAt.toISOString();
}

function toInvite(stored: StoredInvite): OrganizationInvite {
  return {
    id: stored.id,
    email: stored.email,
    role: stored.role,
    expiresAt: stored.expiresAt,
    expired: new Date(stored.expiresAt) < new Date(),
  };
}

function myMember({ me, state }: OrganizationMockContext) {
  return state.members.find((member) => member.id === me.id) ?? null;
}

function requireMember(context: OrganizationMockContext) {
  const member = myMember(context);
  if (!member || !context.state.organization) {
    throw mockApiError(403, "not_member");
  }
  return member;
}

function requireAdmin(context: OrganizationMockContext) {
  if (requireMember(context).role !== "admin") {
    throw mockApiError(403, "forbidden");
  }
}

function isLastAdmin(state: OrganizationMockState, member: OrganizationMember) {
  const admins = state.members.filter((item) => item.role === "admin");
  return member.role === "admin" && admins.length === 1;
}

function roleFromDemoToken(token: string): OrganizationRole {
  return roles.find((role) => token.endsWith(role)) ?? "employee";
}

function resolveInvite(
  { state }: OrganizationMockContext,
  token: string,
): ResolvedInvite {
  if (token.startsWith(wrongAccountTokenPrefix)) {
    throw mockApiError(403, "invite_wrong_account");
  }
  if (state.usedTokens.includes(token)) {
    throw mockApiError(410, "invite_expired");
  }
  if (token.startsWith(demoTokenPrefix)) {
    return {
      organizationName: "Escritório Demonstração",
      role: roleFromDemoToken(token),
      expiresAt: inviteExpiration(),
      stored: null,
    };
  }
  const stored = state.invites.find((invite) => invite.token === token);
  const expired = stored && new Date(stored.expiresAt) < new Date();
  if (!stored || expired || !state.organization) {
    throw mockApiError(410, "invite_expired");
  }
  return {
    organizationName: state.organization.name,
    role: stored.role,
    expiresAt: stored.expiresAt,
    stored,
  };
}

function seedMembers(): OrganizationMember[] {
  const joinedAt = new Date().toISOString();
  return [
    {
      id: newId(),
      fullName: "Marina Albuquerque",
      email: "marina.albuquerque@exemplo.com.br",
      role: "employee",
      joinedAt,
    },
    {
      id: newId(),
      fullName: "Rafael Tavares",
      email: "rafael.tavares@exemplo.com.br",
      role: "consultant",
      joinedAt,
    },
  ];
}

export async function getMockOrganization(): Promise<MyOrganization | null> {
  const context = await loadOrganizationMockContext();
  const member = myMember(context);
  const { organization } = context.state;
  if (!member || !organization) return null;
  return { id: organization.id, name: organization.name, role: member.role };
}

export async function createMockOrganization({
  name,
}: NewOrganization): Promise<MyOrganization> {
  const context = await loadOrganizationMockContext();
  if (myMember(context)) throw mockApiError(409, "already_in_organization");
  const { me } = context;
  const organization = { id: newId(), name: name.trim() };
  const admin: OrganizationMember = {
    id: me.id,
    fullName: me.fullName,
    email: me.email,
    role: "admin",
    joinedAt: new Date().toISOString(),
  };
  writeOrganizationMockState({
    ownerId: me.id,
    organization,
    members: [admin, ...seedMembers()],
    invites: [],
    usedTokens: context.state.usedTokens,
  });
  return { ...organization, role: "admin" };
}

export async function listMockMembers(): Promise<OrganizationMember[]> {
  const context = await loadOrganizationMockContext();
  requireAdmin(context);
  return context.state.members;
}

export async function changeMockMemberRole({
  memberId,
  role,
}: NewMemberRole): Promise<OrganizationMember> {
  const context = await loadOrganizationMockContext();
  requireAdmin(context);
  const { state } = context;
  const target = state.members.find((member) => member.id === memberId);
  if (!target) throw mockApiError(404, "not_found");
  if (role !== "admin" && isLastAdmin(state, target)) {
    throw mockApiError(409, "last_admin");
  }
  const updated = { ...target, role };
  writeOrganizationMockState({
    ...state,
    members: state.members.map((member) =>
      member.id === memberId ? updated : member,
    ),
  });
  return updated;
}

export async function removeMockMember(memberId: string): Promise<void> {
  const context = await loadOrganizationMockContext();
  const requester = requireMember(context);
  if (requester.role !== "admin" && requester.id !== memberId) {
    throw mockApiError(403, "forbidden");
  }
  const { state } = context;
  const target = state.members.find((member) => member.id === memberId);
  if (!target) throw mockApiError(404, "not_found");
  if (isLastAdmin(state, target)) throw mockApiError(409, "last_admin");
  writeOrganizationMockState({
    ...state,
    members: state.members.filter((member) => member.id !== memberId),
  });
}

export async function listMockInvites(): Promise<OrganizationInvite[]> {
  const context = await loadOrganizationMockContext();
  requireAdmin(context);
  return context.state.invites.map(toInvite);
}

export async function createMockInvite({
  email,
  role,
}: NewInvite): Promise<OrganizationInvite> {
  const context = await loadOrganizationMockContext();
  requireAdmin(context);
  const normalizedEmail = email.trim().toLowerCase();
  if (normalizedEmail.includes(unknownAccountEmailMarker)) {
    throw mockApiError(404, "account_not_found");
  }
  const { state } = context;
  if (state.members.some((member) => member.email === normalizedEmail)) {
    throw mockApiError(409, "already_in_organization");
  }
  const invite: StoredInvite = {
    id: newId(),
    email: normalizedEmail,
    role,
    token: newToken(),
    expiresAt: inviteExpiration(),
  };
  writeOrganizationMockState({
    ...state,
    invites: [
      ...state.invites.filter((item) => item.email !== normalizedEmail),
      invite,
    ],
  });
  return toInvite(invite);
}

export async function resendMockInvite(
  inviteId: string,
): Promise<OrganizationInvite> {
  const context = await loadOrganizationMockContext();
  requireAdmin(context);
  const { state } = context;
  const current = state.invites.find((invite) => invite.id === inviteId);
  if (!current) throw mockApiError(404, "not_found");
  const renewed = {
    ...current,
    token: newToken(),
    expiresAt: inviteExpiration(),
  };
  writeOrganizationMockState({
    ...state,
    invites: state.invites.map((invite) =>
      invite.id === inviteId ? renewed : invite,
    ),
  });
  return toInvite(renewed);
}

export async function cancelMockInvite(inviteId: string): Promise<void> {
  const context = await loadOrganizationMockContext();
  requireAdmin(context);
  const { state } = context;
  if (!state.invites.some((invite) => invite.id === inviteId)) {
    throw mockApiError(404, "not_found");
  }
  writeOrganizationMockState({
    ...state,
    invites: state.invites.filter((invite) => invite.id !== inviteId),
  });
}

export async function previewMockInvite(token: string): Promise<InvitePreview> {
  const context = await loadOrganizationMockContext();
  const { organizationName, role, expiresAt } = resolveInvite(context, token);
  return { organizationName, role, expiresAt };
}

export async function acceptMockInvite(
  token: string,
): Promise<InviteAcceptance> {
  const context = await loadOrganizationMockContext();
  const invite = resolveInvite(context, token);
  if (myMember(context)) throw mockApiError(409, "already_in_organization");
  const { me, state } = context;
  const joined: OrganizationMember = {
    id: me.id,
    fullName: me.fullName,
    email: me.email,
    role: invite.role,
    joinedAt: new Date().toISOString(),
  };
  const usedTokens = [...state.usedTokens, token];

  if (invite.stored && state.organization) {
    const { id, name } = state.organization;
    const acceptedId = invite.stored.id;
    writeOrganizationMockState({
      ...state,
      members: [...state.members, joined],
      invites: state.invites.filter((item) => item.id !== acceptedId),
      usedTokens,
    });
    return { organizationId: id, organizationName: name, role: invite.role };
  }

  const organization = { id: newId(), name: invite.organizationName };
  writeOrganizationMockState({
    ownerId: me.id,
    organization,
    members: [
      {
        id: newId(),
        fullName: "Helena Castro",
        email: "helena.castro@exemplo.com.br",
        role: "admin",
        joinedAt: new Date().toISOString(),
      },
      joined,
    ],
    invites: [],
    usedTokens,
  });
  return {
    organizationId: organization.id,
    organizationName: organization.name,
    role: invite.role,
  };
}
