import { Link } from "react-router";
import { RecordField } from "@/components/records/record-field";
import { RecordStatusBadge } from "@/components/records/record-status-badge";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Heading } from "@/components/ui/heading";
import { Text } from "@/components/ui/text";
import { formatDateTimeUtc } from "@/lib/format";
import type { CaptureStatus } from "@/services/records";

type ScreenshotProgressProps = {
  capture: Pick<
    CaptureStatus,
    "id" | "title" | "url" | "status" | "startedAt" | "finishedAt"
  >;
  cancelling: boolean;
  cancelError?: string;
  onCancel: () => void;
  onReset: () => void;
};

const statusMessages: Record<CaptureStatus["status"], string> = {
  queued:
    "Captura na fila. Aguardando um navegador isolado no servidor para iniciar…",
  in_progress:
    "Capturando a página no servidor, calculando SHA-256 e assinando o manifesto…",
  completed:
    "Captura concluída e manifesto assinado com sucesso. O hash foi enviado por e-mail ao responsável.",
  failed:
    "A captura falhou. O crédito reservado foi devolvido à carteira utilizada.",
  cancelled:
    "Captura cancelada. O crédito reservado foi devolvido à carteira utilizada.",
};

function ScreenshotProgressCard({
  capture,
  cancelling,
  cancelError,
  onCancel,
  onReset,
}: ScreenshotProgressProps) {
  const active =
    capture.status === "queued" || capture.status === "in_progress";

  return (
    <Card>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Heading size="page" level="h1">
          {capture.title}
        </Heading>
        <RecordStatusBadge status={capture.status} labelled />
      </div>
      <Text muted={active}>{statusMessages[capture.status]}</Text>
      <dl className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
        <RecordField label="Id do registro" mono>
          {capture.id}
        </RecordField>
        <RecordField label="Início (UTC)" mono>
          {formatDateTimeUtc(capture.startedAt)}
        </RecordField>
        <RecordField label="Endereço do site" mono wide>
          {capture.url}
        </RecordField>
        {capture.finishedAt ? (
          <RecordField label="Fim (UTC)" mono>
            {formatDateTimeUtc(capture.finishedAt)}
          </RecordField>
        ) : null}
      </dl>
      {cancelError ? <Alert>{cancelError}</Alert> : null}
      <div className="flex flex-wrap items-center gap-3 border-t border-line pt-4">
        {active ? (
          <Button
            variant="danger"
            disabled={cancelling}
            onClick={onCancel}
          >
            {cancelling ? "Cancelando…" : "Cancelar captura"}
          </Button>
        ) : null}
        {capture.status === "completed" ? (
          <Button asChild>
            <Link to={`/records/${capture.id}`}>Ver detalhes do registro</Link>
          </Button>
        ) : null}
        {!active ? (
          <Button variant="outline" onClick={onReset}>
            {capture.status === "failed" ? "Tentar novamente" : "Novo registro"}
          </Button>
        ) : null}
      </div>
    </Card>
  );
}

export { ScreenshotProgressCard };
