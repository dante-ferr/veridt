import { createQueryKeys } from "@lukemorales/query-key-factory";
import {
  getMyOrganization,
  listInvites,
  listMembers,
  previewInvite,
} from "@/services/organizations";

export const organizationKeys = createQueryKeys("organizations", {
  me: { queryKey: null, queryFn: getMyOrganization },
  members: { queryKey: null, queryFn: listMembers },
  invites: { queryKey: null, queryFn: listInvites },
  invitePreview: (token: string) => ({
    queryKey: [token],
    queryFn: () => previewInvite(token),
  }),
});
