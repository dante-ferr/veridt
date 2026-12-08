import { Alert } from "@/components/ui/alert";
import { Card } from "@/components/ui/card";
import { Heading } from "@/components/ui/heading";
import { Hint } from "@/components/ui/hint";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { OrganizationRole } from "@/services/organizations";
import { InviteRow } from "./invite-row";
import { QueryFeedback } from "./query-feedback";

type PendingInvitesCardInvite = {
  id: string;
  email: string;
  role: OrganizationRole;
  expiresAt: string;
  expired: boolean;
};

type PendingInvitesCardProps = {
  invites: PendingInvitesCardInvite[] | undefined;
  pending: boolean;
  busy: boolean;
  loadError?: string;
  actionError?: string;
  onResend: (inviteId: string) => void;
  onCancel: (inviteId: string) => void;
};

function PendingInvitesCard({
  invites = [],
  pending,
  busy,
  loadError,
  actionError,
  onResend,
  onCancel,
}: PendingInvitesCardProps) {
  return (
    <Card>
      <Heading>Convites pendentes</Heading>
      <QueryFeedback
        pending={pending}
        pendingLabel="Carregando convites…"
        errorText={loadError}
      />
      {actionError ? <Alert>{actionError}</Alert> : null}
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>E-mail</TableHead>
            <TableHead>Papel</TableHead>
            <TableHead>Válido até (UTC)</TableHead>
            <TableHead>
              <span className="sr-only">Ações</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {invites.map((invite) => (
            <InviteRow
              key={invite.id}
              email={invite.email}
              role={invite.role}
              expiresAt={invite.expiresAt}
              expired={invite.expired}
              busy={busy}
              onResend={() => onResend(invite.id)}
              onCancel={() => onCancel(invite.id)}
            />
          ))}
          {!pending && !loadError && invites.length === 0 ? (
            <TableRow>
              <TableCell colSpan={4}>Nenhum convite pendente.</TableCell>
            </TableRow>
          ) : null}
        </TableBody>
      </Table>
      <Hint>
        O convite vale por 7 dias. Ao reenviar, o link anterior deixa de
        funcionar.
      </Hint>
    </Card>
  );
}

export { PendingInvitesCard };
