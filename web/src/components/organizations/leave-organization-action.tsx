import { ActionRow } from "@/components/ui/action-row";
import { Alert } from "@/components/ui/alert";
import { Hint } from "@/components/ui/hint";
import { ConfirmAction } from "./confirm-action";

type LeaveOrganizationActionProps = {
  organizationName: string;
  lastAdmin: boolean;
  busy: boolean;
  errorText?: string;
  onLeave: () => void;
};

function LeaveOrganizationAction({
  organizationName,
  lastAdmin,
  busy,
  errorText,
  onLeave,
}: LeaveOrganizationActionProps) {
  return (
    <div className="flex flex-col gap-2 border-t border-line pt-4">
      {errorText ? <Alert>{errorText}</Alert> : null}
      <ActionRow className="flex-wrap">
        {lastAdmin ? (
          <Hint>
            Você é o único admin. Promova outro membro a admin antes de sair.
          </Hint>
        ) : (
          <Hint>
            Depois de sair, você só volta com um novo convite. Seus registros
            pessoais não mudam.
          </Hint>
        )}
        <ConfirmAction
          triggerLabel="Sair da organização"
          title="Sair da organização?"
          description={`Você perde o acesso a ${organizationName} e ao acervo dela. Para voltar, um admin precisa enviar um novo convite.`}
          confirmLabel="Sair"
          disabled={lastAdmin || busy}
          onConfirm={onLeave}
        />
      </ActionRow>
    </div>
  );
}

export { LeaveOrganizationAction };
