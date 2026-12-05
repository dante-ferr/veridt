import { StateBadge } from "@/components/ui/state-badge";
import type { RecordStatus } from "@/services/records";

const recordStatuses = {
  queued: { code: "NA FILA", tone: "neutral" },
  in_progress: { code: "EM ANDAMENTO", tone: "pending" },
  completed: { code: "CONCLUÍDO", tone: "ok" },
  failed: { code: "FALHOU", tone: "fail" },
  cancelled: { code: "CANCELADO", tone: "neutral" },
} as const;

function RecordStatusBadge({ status }: { status: RecordStatus }) {
  return <StateBadge {...recordStatuses[status]} />;
}

export { RecordStatusBadge };
