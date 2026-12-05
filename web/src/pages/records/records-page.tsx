import { useState } from "react";
import { RecordStatusBadge } from "@/components/records/record-status-badge";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Heading } from "@/components/ui/heading";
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

  return (
    <>
      <Heading size="page" level="h1">
        Registros
      </Heading>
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
              <TableHead>Detalhes</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {records.items.map((record) => (
              <TableRow key={record.id}>
                <TableCell>{record.title}</TableCell>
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
                  <TextLink to={`/records/${record.id}`}>Ver detalhes</TextLink>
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
      {pageCount > 1 ? (
        <div className="flex items-center justify-end gap-3">
          <Button
            variant="outline"
            disabled={page <= 1}
            onClick={() => setPage(page - 1)}
          >
            Anterior
          </Button>
          <Text muted>
            Página {page} de {pageCount}
          </Text>
          <Button
            variant="outline"
            disabled={page >= pageCount}
            onClick={() => setPage(page + 1)}
          >
            Próxima
          </Button>
        </div>
      ) : null}
    </>
  );
}
