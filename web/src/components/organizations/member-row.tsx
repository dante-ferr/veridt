import { Hint } from "@/components/ui/hint";
import { TableCell, TableRow } from "@/components/ui/table";
import { formatDate } from "@/lib/format-date";
import type { OrganizationRole } from "@/services/organizations";
import { ConfirmAction } from "./confirm-action";
import { RoleSelect } from "./role-select";

type MemberRowProps = {
  name: string;
  email: string;
  role: OrganizationRole;
  joinedAt: string;
  isSelf: boolean;
  locked: boolean;
  busy: boolean;
  onChangeRole: (role: OrganizationRole) => void;
  onRemove: () => void;
};

function MemberRow({
  name,
  email,
  role,
  joinedAt,
  isSelf,
  locked,
  busy,
  onChangeRole,
  onRemove,
}: MemberRowProps) {
  return (
    <TableRow>
      <TableCell className="font-sans text-[15px]">
        <span className="flex items-center gap-2">
          {name}
          {isSelf ? <Hint>você</Hint> : null}
        </span>
      </TableCell>
      <TableCell>{email}</TableCell>
      <TableCell>
        <RoleSelect
          value={role}
          ariaLabel={`Papel de ${name}`}
          disabled={locked || busy}
          onChange={onChangeRole}
        />
      </TableCell>
      <TableCell>{formatDate(joinedAt)}</TableCell>
      <TableCell className="text-right">
        <ConfirmAction
          triggerLabel="Remover"
          title={`Remover ${name}?`}
          description="A pessoa perde o acesso à organização na próxima requisição. Os registros que ela já criou continuam no acervo."
          confirmLabel="Remover"
          disabled={isSelf || locked || busy}
          onConfirm={onRemove}
        />
      </TableCell>
    </TableRow>
  );
}

export { MemberRow };
