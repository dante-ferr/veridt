import type {
  OrganizationMember,
  OrganizationRole,
} from "@/services/organizations";

const storageKey = "veridt-mock-organization";

export type StoredOrganization = {
  id: string;
  name: string;
};

export type StoredInvite = {
  id: string;
  email: string;
  role: OrganizationRole;
  token: string;
  expiresAt: string;
};

export type OrganizationMockState = {
  ownerId: string;
  organization: StoredOrganization | null;
  members: OrganizationMember[];
  invites: StoredInvite[];
  usedTokens: string[];
};

function emptyState(ownerId: string): OrganizationMockState {
  return {
    ownerId,
    organization: null,
    members: [],
    invites: [],
    usedTokens: [],
  };
}

export function readOrganizationMockState(
  ownerId: string,
): OrganizationMockState {
  const raw = localStorage.getItem(storageKey);
  if (!raw) return emptyState(ownerId);
  try {
    const stored = JSON.parse(raw) as OrganizationMockState;
    return stored.ownerId === ownerId ? stored : emptyState(ownerId);
  } catch {
    return emptyState(ownerId);
  }
}

export function writeOrganizationMockState(state: OrganizationMockState) {
  localStorage.setItem(storageKey, JSON.stringify(state));
}
