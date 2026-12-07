import { CreateOrganizationCard } from "@/components/organizations/create-organization-card";
import { useCreateOrganization } from "@/hooks/organizations/use-create-organization";

export function NoOrganizationView() {
  const createOrganization = useCreateOrganization();

  return <CreateOrganizationCard onCreate={createOrganization.mutateAsync} />;
}
