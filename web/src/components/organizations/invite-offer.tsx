import { Link } from "react-router";
import { ActionRow } from "@/components/ui/action-row";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Heading } from "@/components/ui/heading";
import { Hint } from "@/components/ui/hint";
import { Text } from "@/components/ui/text";
import { formatDate } from "@/lib/format-date";
import type { OrganizationRole } from "@/services/organizations";
import { RoleBadge } from "./role-badge";
import { RoleCapabilities } from "./role-capabilities";

type InviteOfferProps = {
  organizationName: string;
  role: OrganizationRole;
  expiresAt: string;
  accepting: boolean;
  errorText?: string;
  onAccept: () => void;
};

function InviteOffer({
  organizationName,
  role,
  expiresAt,
  accepting,
  errorText,
  onAccept,
}: InviteOfferProps) {
  return (
    <>
      <Heading>Convite para {organizationName}</Heading>
      <div className="flex items-center gap-2">
        <Text muted>Seu papel seria</Text>
        <RoleBadge role={role} />
      </div>
      <RoleCapabilities role={role} />
      <Text muted>Válido até {formatDate(expiresAt)} (UTC).</Text>
      <Hint>
        Cada pessoa pertence a uma só organização. Para trocar, saia da atual e
        aceite o novo convite.
      </Hint>
      {errorText ? <Alert>{errorText}</Alert> : null}
      <ActionRow>
        <Button variant="outline" asChild>
          <Link to="/credits">Agora não</Link>
        </Button>
        <Button disabled={accepting} onClick={onAccept}>
          {accepting ? "Entrando…" : "Aceitar convite"}
        </Button>
      </ActionRow>
    </>
  );
}

export { InviteOffer };
