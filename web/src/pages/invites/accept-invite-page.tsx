import { useSearchParams } from "react-router";
import { AuthLayout } from "@/components/auth/auth-layout";
import { InviteNotice } from "@/components/organizations/invite-notice";
import { InviteOffer } from "@/components/organizations/invite-offer";
import { roleLabels } from "@/components/organizations/organization-roles";
import { Card } from "@/components/ui/card";
import { Text } from "@/components/ui/text";
import { useAcceptInvite } from "@/hooks/organizations/use-accept-invite";
import { useGetInvitePreview } from "@/hooks/organizations/use-get-invite-preview";
import { errorMessage, toApiError } from "@/lib/api-error";

const organizationPath = "/organization";

export default function AcceptInvitePage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token") ?? "";
  return <AcceptInviteContent key={token} token={token} />;
}

interface AcceptInviteContentProps {
  token: string;
}

function AcceptInviteContent({ token }: AcceptInviteContentProps) {
  const preview = useGetInvitePreview(token);
  const accept = useAcceptInvite();

  function content() {
    if (accept.isSuccess) {
      const role = roleLabels[accept.data.role].toLowerCase();
      return (
        <InviteNotice
          title={`Você entrou em ${accept.data.organizationName} como ${role}`}
          linkTo={organizationPath}
          linkLabel="Ir para a organização"
        />
      );
    }
    if (
      accept.isError &&
      toApiError(accept.error).code === "already_in_organization"
    ) {
      return (
        <InviteNotice
          title="Você já pertence a uma organização"
          description={errorMessage(accept.error)}
          failed
          linkTo={organizationPath}
          linkLabel="Ver minha organização"
        />
      );
    }
    if (token === "") {
      return (
        <InviteNotice
          title="Convite inválido"
          description="O link não traz um convite. Peça ao admin da organização para enviar de novo."
          failed
          linkTo={organizationPath}
          linkLabel="Ir para a organização"
        />
      );
    }
    if (preview.isPending) return <Text muted>Carregando convite…</Text>;
    if (preview.isError) {
      return (
        <InviteNotice
          title="Não foi possível abrir o convite"
          description={errorMessage(preview.error)}
          failed
          linkTo={organizationPath}
          linkLabel="Ir para a organização"
        />
      );
    }
    return (
      <InviteOffer
        organizationName={preview.data.organizationName}
        role={preview.data.role}
        expiresAt={preview.data.expiresAt}
        accepting={accept.isPending}
        errorText={accept.isError ? errorMessage(accept.error) : undefined}
        onAccept={() => accept.mutate(token)}
      />
    );
  }

  return (
    <AuthLayout>
      <Card className="w-full max-w-[420px]">{content()}</Card>
    </AuthLayout>
  );
}
