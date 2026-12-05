import { useParams } from "react-router";
import { RecordStatusBadge } from "@/components/records/record-status-badge";
import { Alert } from "@/components/ui/alert";
import { Card } from "@/components/ui/card";
import { Heading } from "@/components/ui/heading";
import { Text } from "@/components/ui/text";
import { TextLink } from "@/components/ui/text-link";
import { useGetRecord } from "@/hooks/records/use-get-record";
import { errorMessage } from "@/lib/api-error";
import { formatDateTimeUtc } from "@/lib/format";

const kinds = {
  screenshot: "Captura de tela",
  navigation_video: "Vídeo de navegação",
} as const;

export default function RecordDetailPage() {
  const { id = "" } = useParams();
  const recordQuery = useGetRecord(id);
  const record = recordQuery.data;
  const fields = record
    ? [
        ["Identificador", record.id],
        ["Endereço", record.url],
        ["Tipo", kinds[record.kind]],
        ["Início (UTC)", formatDateTimeUtc(record.startedAt)],
        [
          "Fim (UTC)",
          record.finishedAt ? formatDateTimeUtc(record.finishedAt) : "—",
        ],
        ["Imagens", record.imageCount],
        ["Vídeos", record.videoCount],
        ["Usuário responsável", record.authorName ?? "—"],
      ]
    : [];

  return (
    <>
      <TextLink to="/records">Voltar aos registros</TextLink>
      {recordQuery.isPending ? <Text muted>Carregando registro…</Text> : null}
      {recordQuery.isError ? (
        <Alert>{errorMessage(recordQuery.error)}</Alert>
      ) : null}
      {record ? (
        <>
          <Heading size="page" level="h1">
            {record.title}
          </Heading>
          <Card>
            <div>
              <RecordStatusBadge status={record.status} />
            </div>
            <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-[max-content_1fr]">
              {fields.map(([label, value]) => (
                <div key={label} className="contents">
                  <dt className="text-[13px] leading-5 text-ink-muted">
                    {label}
                  </dt>
                  <dd className="font-mono text-[13px] leading-5 break-all">
                    {value}
                  </dd>
                </div>
              ))}
            </dl>
          </Card>
        </>
      ) : null}
    </>
  );
}
