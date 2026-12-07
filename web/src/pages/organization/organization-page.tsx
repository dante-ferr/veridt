import { Alert } from "@/components/ui/alert";
import { Heading } from "@/components/ui/heading";
import { Text } from "@/components/ui/text";
import { useGetMyOrganization } from "@/hooks/organizations/use-get-my-organization";
import { useGetMe } from "@/hooks/session/use-get-me";
import { errorMessage } from "@/lib/api-error";
import { isDevelopment } from "@/lib/environment";
import { can } from "@/lib/organization-permissions";
import { AdminManagement } from "./admin-management";
import { MemberView } from "./member-view";
import { NoOrganizationView } from "./no-organization-view";
import { OrganizationDevTools } from "./organization-dev-tools";

export default function OrganizationPage() {
  const me = useGetMe();
  const organization = useGetMyOrganization();
  const error = organization.error ?? me.error;
  const currentUserId = me.data?.id;
  const membership = organization.data;

  return (
    <>
      <Heading size="page" level="h1">
        Organização
      </Heading>
      {organization.isPending || me.isPending ? (
        <Text muted>Carregando organização…</Text>
      ) : null}
      {error ? <Alert>{errorMessage(error)}</Alert> : null}
      {membership === null ? <NoOrganizationView /> : null}
      {membership && currentUserId ? (
        <>
          <MemberView
            name={membership.name}
            role={membership.role}
            currentUserId={currentUserId}
          />
          {can(membership.role, "manage_members") ? (
            <AdminManagement currentUserId={currentUserId} />
          ) : null}
          {isDevelopment ? <OrganizationDevTools role={membership.role} /> : null}
        </>
      ) : null}
    </>
  );
}
