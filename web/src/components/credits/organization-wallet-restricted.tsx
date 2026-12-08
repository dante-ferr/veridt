import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Text } from "@/components/ui/text";

interface OrganizationWalletRestrictedProps {
  onUsePersonal: () => void;
}

function OrganizationWalletRestricted({
  onUsePersonal,
}: OrganizationWalletRestrictedProps) {
  return (
    <Card>
      <Text>Seu papel não permite ver nem comprar créditos da organização.</Text>
      <div>
        <Button variant="outline" onClick={onUsePersonal}>
          Usar contexto pessoal
        </Button>
      </div>
    </Card>
  );
}

export { OrganizationWalletRestricted };
