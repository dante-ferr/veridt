import { StateBadge } from "@/components/ui/state-badge";
import type { RecordStatus } from "@/services/records";

const recordStatuses = {
  queued: { code: "NA_FILA", label: "Na fila", tone: "neutral" },
  in_progress: { code: "EM_ANDAMENTO", label: "Em andamento", tone: "pending" },
  completed: { code: "CONCLUIDO", label: "Concluído", tone: "ok" },
  failed: { code: "FALHOU", label: "Falhou", tone: "fail" },
  cancelled: { code: "CANCELADO", label: "Cancelado", tone: "neutral" },
} as const;

function RecordStatusBadge({
  status,
  labelled = false,
}: {
  status: RecordStatus;
  labelled?: boolean;
}) {
  const { code, label, tone } = recordStatuses[status];
  return (
    <StateBadge code={code} tone={tone} label={labelled ? label : undefined} />
  );
}

export { RecordStatusBadge };
