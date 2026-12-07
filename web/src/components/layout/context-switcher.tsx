import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface ContextSwitcherProps {
  organizationId: string | null;
  organization: { id: string; name: string };
  onChange: (organizationId: string | null) => void;
}

const personalValue = "personal";

function ContextSwitcher({
  organizationId,
  organization,
  onChange,
}: ContextSwitcherProps) {
  return (
    <Select
      value={organizationId ?? personalValue}
      onValueChange={(value) =>
        onChange(value === personalValue ? null : value)
      }
    >
      <SelectTrigger aria-label="Contexto" className="w-auto min-w-40">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={personalValue}>Pessoal</SelectItem>
        <SelectItem value={organization.id}>{organization.name}</SelectItem>
      </SelectContent>
    </Select>
  );
}

export { ContextSwitcher };
