import { Badge } from "@/components/ui/badge";

interface ContextBadgeProps {
  name: string;
}

function ContextBadge({ name }: ContextBadgeProps) {
  return <Badge title="Contexto ativo">{name}</Badge>;
}

export { ContextBadge };
