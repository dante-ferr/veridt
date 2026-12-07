import { Link } from "react-router";
import { Wordmark } from "@/components/brand/wordmark";
import { ContextSwitcher } from "@/components/layout/context-switcher";
import { ContextBadge } from "@/components/organizations/context-badge";
import { Button } from "@/components/ui/button";
import { TextLink } from "@/components/ui/text-link";

const navigation = [
  { to: "/records", label: "Registros" },
  { to: "/records/new", label: "Novo registro" },
  { to: "/credits", label: "Créditos" },
  { to: "/organization", label: "Organizações" },
  { to: "/account", label: "Minha conta" },
];

interface AppHeaderProps {
  userName: string;
  balance: number | null;
  showCredits: boolean;
  organization: { id: string; name: string } | null;
  organizationId: string | null;
  onChangeContext: (organizationId: string | null) => void;
  onSignOut: () => void;
  signingOut: boolean;
}

function AppHeader({
  userName,
  balance,
  showCredits,
  organization,
  organizationId,
  onChangeContext,
  onSignOut,
  signingOut,
}: AppHeaderProps) {
  const visibleNavigation = showCredits
    ? navigation
    : navigation.filter((item) => item.to !== "/credits");
  const activeOrganizationName =
    organization && organization.id === organizationId
      ? organization.name
      : null;
  return (
    <header className="flex flex-col items-start gap-4 bg-surface px-6 py-4 shadow-[inset_0_-1px_0_var(--line)] md:flex-row md:items-center md:justify-between md:gap-6">
      <div className="flex flex-wrap items-center gap-6">
        <Link
          to="/records"
          className="outline-none focus-visible:outline-2 focus-visible:outline-seal"
        >
          <Wordmark className="text-xl leading-7" />
        </Link>
        <nav aria-label="Principal" className="flex flex-wrap gap-4">
          {visibleNavigation.map((item) => (
            <TextLink key={item.to} to={item.to} size="md">
              {item.label}
            </TextLink>
          ))}
        </nav>
      </div>
      <div className="flex flex-wrap items-center gap-4 md:gap-6">
        {organization ? (
          <ContextSwitcher
            organizationId={organizationId}
            organization={organization}
            onChange={onChangeContext}
          />
        ) : null}
        {activeOrganizationName ? (
          <ContextBadge name={activeOrganizationName} />
        ) : null}
        {showCredits ? (
          <span className="text-[13px] leading-[18px] text-ink-muted">
            Saldo {balance ?? 0} créditos
          </span>
        ) : null}
        <span className="text-[15px] leading-[22px] text-ink">{userName}</span>
        <Button variant="outline" onClick={onSignOut} disabled={signingOut}>
          Sair
        </Button>
      </div>
    </header>
  );
}

export { AppHeader };
