import { useEffect } from "react";
import { Navigate, Outlet } from "react-router";
import { AppHeader } from "@/components/layout/app-header";
import { Alert } from "@/components/ui/alert";
import { useCreditContext } from "@/hooks/credits/use-credit-context";
import { useGetCreditBalance } from "@/hooks/credits/use-get-credit-balance";
import { useOrganizationContextGuard } from "@/hooks/layout/use-organization-context-guard";
import { useGetMyOrganization } from "@/hooks/organizations/use-get-my-organization";
import { resetClientState } from "@/hooks/session/reset-client-state";
import { useGetMe } from "@/hooks/session/use-get-me";
import { useSignOut } from "@/hooks/session/use-sign-out";
import { useOrganizationContextStore } from "@/stores/organization-context-store";
import { useSessionStore } from "@/stores/session-store";

function AppLayout() {
  const authenticated = useSessionStore(
    (state) => state.status === "authenticated",
  );

  useEffect(() => {
    if (!authenticated) resetClientState();
  }, [authenticated]);

  if (!authenticated) return <Navigate to="/login" replace />;
  return <SignedInLayout />;
}

function SignedInLayout() {
  const me = useGetMe();
  const balance = useGetCreditBalance();
  const organization = useGetMyOrganization();
  const creditContext = useCreditContext();
  const setOrganizationId = useOrganizationContextStore(
    (state) => state.setOrganizationId,
  );
  const signOut = useSignOut();
  const membershipLost = useOrganizationContextGuard({
    creditError: balance.error,
  });
  const showCredits = !creditContext.isOrganization || creditContext.allowed;

  return (
    <div className="min-h-svh">
      <AppHeader
        userName={me.data?.fullName ?? "—"}
        balance={balance.data?.available ?? null}
        showCredits={showCredits}
        organization={
          organization.data
            ? { id: organization.data.id, name: organization.data.name }
            : null
        }
        organizationId={creditContext.organizationId}
        onChangeContext={setOrganizationId}
        onSignOut={() => signOut.mutate()}
        signingOut={signOut.isPending}
      />
      <div className="mx-auto flex w-full max-w-[1120px] flex-col gap-6 px-6 py-8">
        {membershipLost ? (
          <Alert>Você não faz mais parte da organização.</Alert>
        ) : null}
        <Outlet />
      </div>
    </div>
  );
}

export { AppLayout };
