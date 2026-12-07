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
import { soleAdminId } from "@/lib/organization-permissions";
import type { OrganizationRole } from "@/services/organizations";
import { MemberRow } from "./member-row";
import { QueryFeedback } from "./query-feedback";

type MembersCardMember = {
  id: string;
  fullName: string;
  email: string;
  role: OrganizationRole;
  joinedAt: string;
};

type MembersCardProps = {
  members: MembersCardMember[] | undefined;
  currentUserId: string;
  pending: boolean;
  busy: boolean;
  loadError?: string;
  actionError?: string;
  onChangeRole: (memberId: string, role: OrganizationRole) => void;
  onRemove: (memberId: string) => void;
};

function MembersCard({
  members = [],
  currentUserId,
  pending,
  busy,
  loadError,
  actionError,
  onChangeRole,
  onRemove,
}: MembersCardProps) {
  const lockedId = soleAdminId(members);

  return (
    <Card>
      <Heading>Membros</Heading>
      <QueryFeedback
        pending={pending}
        pendingLabel="Carregando membros…"
        errorText={loadError}
      />
      {actionError ? <Alert>{actionError}</Alert> : null}
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Nome</TableHead>
            <TableHead>E-mail</TableHead>
            <TableHead>Papel</TableHead>
            <TableHead>Desde (UTC)</TableHead>
            <TableHead>
              <span className="sr-only">Ações</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {members.map((member) => (
            <MemberRow
              key={member.id}
              name={member.fullName}
              email={member.email}
              role={member.role}
              joinedAt={member.joinedAt}
              isSelf={member.id === currentUserId}
              locked={member.id === lockedId}
              busy={busy}
              onChangeRole={(role) => onChangeRole(member.id, role)}
              onRemove={() => onRemove(member.id)}
            />
          ))}
          {!pending && !loadError && members.length === 0 ? (
            <TableRow>
              <TableCell colSpan={5}>Nenhum membro.</TableCell>
            </TableRow>
          ) : null}
        </TableBody>
      </Table>
      {lockedId ? (
        <Hint>
          A organização precisa de ao menos um admin. Para mudar o papel ou
          remover o único admin, promova outro membro antes.
        </Hint>
      ) : null}
    </Card>
  );
}

export { MembersCard };
