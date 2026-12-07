import type { ReactNode } from "react";
import { OrganizationWalletRestricted } from "@/components/credits/organization-wallet-restricted";
import { PurchaseContextNotice } from "@/components/credits/purchase-context-notice";
import { Text } from "@/components/ui/text";
import { useCreditContext } from "@/hooks/credits/use-credit-context";
import { useOrganizationContextStore } from "@/stores/organization-context-store";

interface CreditsContextGateProps {
  children: ReactNode;
}

function CreditsContextGate({ children }: CreditsContextGateProps) {
  const { organizationName, isOrganization, resolved, allowed } =
    useCreditContext();
  const setOrganizationId = useOrganizationContextStore(
    (state) => state.setOrganizationId,
  );

  if (isOrganization && !resolved) return <Text muted>Carregando…</Text>;
  if (isOrganization && !allowed) {
    return (
      <OrganizationWalletRestricted
        onUsePersonal={() => setOrganizationId(null)}
      />
    );
  }
  return (
    <>
      <PurchaseContextNotice organizationName={organizationName} />
      {children}
    </>
  );
}

export { CreditsContextGate };
