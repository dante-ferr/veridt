import { InviteMemberCard } from "@/components/organizations/invite-member-card";
import { MembersCard } from "@/components/organizations/members-card";
import { PendingInvitesCard } from "@/components/organizations/pending-invites-card";
import { useCancelInvite } from "@/hooks/organizations/use-cancel-invite";
import { useChangeMemberRole } from "@/hooks/organizations/use-change-member-role";
import { useCreateInvite } from "@/hooks/organizations/use-create-invite";
import { useGetOrganizationInvites } from "@/hooks/organizations/use-get-organization-invites";
import { useGetOrganizationMembers } from "@/hooks/organizations/use-get-organization-members";
import { useRemoveMember } from "@/hooks/organizations/use-remove-member";
import { useResendInvite } from "@/hooks/organizations/use-resend-invite";
import { errorMessage } from "@/lib/api-error";

type AdminManagementProps = {
  currentUserId: string;
};

function failureOf(...errors: unknown[]): string | undefined {
  const failure = errors.find((error) => error != null);
  return failure ? errorMessage(failure) : undefined;
}

export function AdminManagement({ currentUserId }: AdminManagementProps) {
  const members = useGetOrganizationMembers();
  const invites = useGetOrganizationInvites();
  const changeRole = useChangeMemberRole();
  const removeMember = useRemoveMember();
  const createInvite = useCreateInvite();
  const resendInvite = useResendInvite();
  const cancelInvite = useCancelInvite();

  return (
    <>
      <MembersCard
        members={members.data}
        currentUserId={currentUserId}
        pending={members.isPending}
        busy={changeRole.isPending || removeMember.isPending}
        loadError={members.isError ? errorMessage(members.error) : undefined}
        actionError={failureOf(changeRole.error, removeMember.error)}
        onChangeRole={(memberId, role) => changeRole.mutate({ memberId, role })}
        onRemove={(memberId) => removeMember.mutate(memberId)}
      />
      <InviteMemberCard onInvite={createInvite.mutateAsync} />
      <PendingInvitesCard
        invites={invites.data}
        pending={invites.isPending}
        busy={resendInvite.isPending || cancelInvite.isPending}
        loadError={invites.isError ? errorMessage(invites.error) : undefined}
        actionError={failureOf(resendInvite.error, cancelInvite.error)}
        onResend={(inviteId) => resendInvite.mutate(inviteId)}
        onCancel={(inviteId) => cancelInvite.mutate(inviteId)}
      />
    </>
  );
}
