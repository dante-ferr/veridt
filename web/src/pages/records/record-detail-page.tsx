import { Link, useParams } from "react-router";
import { ManifestHash } from "@/components/records/manifest-hash";
import { RecordField } from "@/components/records/record-field";
import { RecordStatusBadge } from "@/components/records/record-status-badge";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Heading } from "@/components/ui/heading";
import { Hint } from "@/components/ui/hint";
import { Text } from "@/components/ui/text";
import { TextLink } from "@/components/ui/text-link";
import { useGetMyOrganization } from "@/hooks/organizations/use-get-my-organization";
import { useCancelRecord } from "@/hooks/records/use-cancel-record";
import { useGetRecord } from "@/hooks/records/use-get-record";
import { errorMessage } from "@/lib/api-error";
import { formatDateTimeUtc } from "@/lib/format";
import { can } from "@/lib/organization-permissions";
import { useOrganizationContextStore } from "@/stores/organization-context-store";

const kinds = {
  screenshot: "Captura de tela",
  navigation_video: "Vídeo de navegação",
} as const;

function count(value: number, singular: string) {
  return `${value} ${value === 1 ? singular : `${singular}s`}`;
}

export default function RecordDetailPage() {
  const { id = "" } = useParams();
  const recordQuery = useGetRecord(id);
  const cancelRecord = useCancelRecord();
  const organizationId = useOrganizationContextStore(
    (state) => state.organizationId,
  );
  const organizationQuery = useGetMyOrganization();
  const record = recordQuery.data;

  const canCancel =
    organizationId === null ||
    (organizationQuery.data != null &&
      can(organizationQuery.data.role, "record_evidence"));

  const isActiveScreenshot =
    record?.kind === "screenshot" &&
    (record.status === "queued" || record.status === "in_progress");

  return (
    <>
      <div>
        <TextLink to="/records">← Registros realizados</TextLink>
      </div>
      {recordQuery.isPending ? <Text muted>Carregando registro…</Text> : null}
      {recordQuery.isError ? (
        <Alert>{errorMessage(recordQuery.error)}</Alert>
      ) : null}
      {cancelRecord.isError ? (
        <Alert>{errorMessage(cancelRecord.error)}</Alert>
      ) : null}
      {record ? (
        <>
          <div className="flex flex-col items-start gap-2">
            <Heading size="page" level="h1">
              {record.title}
            </Heading>
            <RecordStatusBadge status={record.status} labelled />
            {record.kind === "navigation_video" &&
            record.status === "in_progress" ? (
              <Button asChild>
                <Link to={`/records/${record.id}/session`}>
                  Abrir navegação
                </Link>
              </Button>
            ) : null}
            {isActiveScreenshot && canCancel ? (
              <Button
                variant="danger"
                disabled={cancelRecord.isPending}
                onClick={() => cancelRecord.mutate(record.id)}
              >
                {cancelRecord.isPending ? "Cancelando…" : "Cancelar captura"}
              </Button>
            ) : null}
          </div>
          <div className="grid items-start gap-5 lg:grid-cols-[1fr_320px]">
            <Card>
              <Heading level="h2">Dados do registro</Heading>
              <dl className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
                <RecordField label="Id do registro" mono>
                  {record.id}
                </RecordField>
                <RecordField label="Usuário responsável">
                  {record.authorName ?? "—"}
                </RecordField>
                <RecordField label="Início" mono>
                  {formatDateTimeUtc(record.startedAt)}
                </RecordField>
                <RecordField label="Fim" mono>
                  {record.finishedAt
                    ? formatDateTimeUtc(record.finishedAt)
                    : "—"}
                </RecordField>
                <RecordField label="Tipos de dados registrados">
                  {kinds[record.kind]}
                </RecordField>
                <RecordField label="Arquivos">
                  {count(record.videoCount, "vídeo")} ·{" "}
                  {record.imageCount === 1
                    ? "1 imagem"
                    : `${record.imageCount} imagens`}
                </RecordField>
                <RecordField label="Endereço do site" mono wide>
                  {record.url}
                </RecordField>
              </dl>
            </Card>
            {record.manifestHash ? (
              <Card>
                <Heading level="h2">Integridade</Heading>
                <ManifestHash hash={record.manifestHash} />
                <Hint>
                  Este hash foi enviado por e-mail ao responsável na conclusão.
                </Hint>
              </Card>
            ) : null}
          </div>
        </>
      ) : null}
    </>
  );
}
