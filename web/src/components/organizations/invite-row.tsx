import { Button } from "@/components/ui/button";
import { TableCell, TableRow } from "@/components/ui/table";
import { formatDate } from "@/lib/format-date";
import type { OrganizationRole } from "@/services/organizations";
import { ConfirmAction } from "./confirm-action";
import { roleLabels } from "./organization-roles";

type InviteRowProps = {
  email: string;
  role: OrganizationRole;
  expiresAt: string;
  expired: boolean;
  busy: boolean;
  onResend: () => void;
  onCancel: () => void;
};

function InviteRow({
  email,
  role,
  expiresAt,
  expired,
  busy,
  onResend,
  onCancel,
}: InviteRowProps) {
  return (
    <TableRow>
      <TableCell>{email}</TableCell>
      <TableCell className="font-sans text-[15px]">{roleLabels[role]}</TableCell>
      <TableCell className={expired ? "text-fail" : undefined}>
        {formatDate(expiresAt)}
        {expired ? " (expirado)" : ""}
      </TableCell>
      <TableCell>
        <span className="flex justify-end gap-2">
          <Button variant="outline" disabled={busy} onClick={onResend}>
            Reenviar
          </Button>
          <ConfirmAction
            triggerLabel="Cancelar"
            title="Cancelar convite?"
            description={`O link enviado para ${email} deixa de funcionar. Você pode convidar a pessoa de novo depois.`}
            confirmLabel="Cancelar convite"
            disabled={busy}
            onConfirm={onCancel}
          />
        </span>
      </TableCell>
    </TableRow>
  );
}

export { InviteRow };
