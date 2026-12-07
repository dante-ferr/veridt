import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Heading } from "@/components/ui/heading";
import { Hint } from "@/components/ui/hint";
import { Label } from "@/components/ui/label";
import { Text } from "@/components/ui/text";
import type { OrganizationRole } from "@/services/organizations";
import { DevInviteLinkRow } from "./dev-invite-link-row";
import { RoleSelect } from "./role-select";

type DevToolsCardInvite = {
  id: string;
  email: string;
};

type DevToolsCardProps = {
  role: OrganizationRole;
  invites: DevToolsCardInvite[];
  busy: boolean;
  onSimulateRole: (role: OrganizationRole) => void;
  onSimulateRemoval: () => void;
  onGenerateLink: (inviteId: string) => Promise<string>;
};

function DevToolsCard({
  role,
  invites,
  busy,
  onSimulateRole,
  onSimulateRemoval,
  onGenerateLink,
}: DevToolsCardProps) {
  return (
    <Card className="border-dashed">
      <Heading>Desenvolvimento</Heading>
      <Hint>
        Visível só em desenvolvimento. Simula situações que dependem de outra
        pessoa ou do servidor.
      </Hint>
      <div className="flex flex-col gap-1">
        <Label htmlFor="simulated-role">Simular papel</Label>
        <div className="max-w-[240px]">
          <RoleSelect
            id="simulated-role"
            value={role}
            disabled={busy}
            onChange={onSimulateRole}
          />
        </div>
      </div>
      <div className="flex flex-col items-start gap-1">
        <Button variant="danger" disabled={busy} onClick={onSimulateRemoval}>
          Simular remoção
        </Button>
        <Hint>Remove o seu vínculo, como se um admin tivesse feito isso.</Hint>
      </div>
      <div className="flex flex-col gap-2">
        <Label>Links de convite</Label>
        {invites.length === 0 ? (
          <Text muted>Nenhum convite pendente.</Text>
        ) : null}
        {invites.map((invite) => (
          <DevInviteLinkRow
            key={invite.id}
            email={invite.email}
            onGenerate={() => onGenerateLink(invite.id)}
          />
        ))}
        <Hint>
          Tokens iniciados em wrong simulam outra conta; iniciados em demo
          aceitam convite de uma organização fictícia (demo-admin,
          demo-employee, demo-consultant).
        </Hint>
      </div>
    </Card>
  );
}

export { DevToolsCard };
