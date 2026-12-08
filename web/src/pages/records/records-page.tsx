import { useState } from "react";
import { Link } from "react-router";
import { RecordStatusBadge } from "@/components/records/record-status-badge";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Heading } from "@/components/ui/heading";
import { Hint } from "@/components/ui/hint";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Text } from "@/components/ui/text";
import { TextLink } from "@/components/ui/text-link";
import { useGetRecords } from "@/hooks/records/use-get-records";
import { errorMessage } from "@/lib/api-error";
import { formatDateTimeUtc } from "@/lib/format";

export default function RecordsPage() {
  const [page, setPage] = useState(1);
  const recordsQuery = useGetRecords(page);
  const records = recordsQuery.data;
  const pageCount = records
    ? Math.max(1, Math.ceil(records.total / records.pageSize))
    : 1;

  const first = records ? (records.page - 1) * records.pageSize + 1 : 0;
  const last = records ? first + records.items.length - 1 : 0;

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Heading size="page" level="h1">
            Registros realizados
          </Heading>
          <Hint>Horários em UTC · ordenados pela data de início</Hint>
        </div>
        <Button asChild>
          <Link to="/records/new">Iniciar registro</Link>
        </Button>
      </div>
      {recordsQuery.isPending ? <Text muted>Carregando registros…</Text> : null}
      {recordsQuery.isError ? (
        <Alert>{errorMessage(recordsQuery.error)}</Alert>
      ) : null}
      {records ? (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Título</TableHead>
              <TableHead>Início (UTC)</TableHead>
              <TableHead>Fim (UTC)</TableHead>
              <TableHead>Estado</TableHead>
              <TableHead>
                <span className="sr-only">Detalhes</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {records.items.map((record) => (
              <TableRow key={record.id} className="hover:bg-seal-tint">
                <TableCell className="font-sans whitespace-normal">
                  <span className="block text-[15px] font-medium">
                    {record.title}
                  </span>
                  <span className="block text-xs text-ink-muted">
                    {record.id}
                  </span>
                </TableCell>
                <TableCell>{formatDateTimeUtc(record.startedAt)}</TableCell>
                <TableCell>
                  {record.finishedAt
                    ? formatDateTimeUtc(record.finishedAt)
                    : "—"}
                </TableCell>
                <TableCell>
                  <RecordStatusBadge status={record.status} />
                </TableCell>
                <TableCell>
                  <TextLink to={`/records/${record.id}`}>
                    {record.status === "queued" ||
                    record.status === "in_progress"
                      ? "Acompanhar"
                      : "Detalhes"}
                  </TextLink>
                </TableCell>
              </TableRow>
            ))}
            {records.items.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5}>Nenhum registro ainda.</TableCell>
              </TableRow>
            ) : null}
          </TableBody>
        </Table>
      ) : null}
      {records && records.total > 0 ? (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Hint>
            Mostrando {first}–{last} de {records.total} registros
          </Hint>
          <div className="flex gap-2">
            <Button
              variant="outline"
              disabled={page <= 1}
              onClick={() => setPage(page - 1)}
            >
              Anterior
            </Button>
            <Button
              variant="outline"
              disabled={page >= pageCount}
              onClick={() => setPage(page + 1)}
            >
              Próxima
            </Button>
          </div>
        </div>
      ) : null}
    </>
  );
}
