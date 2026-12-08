import { OrderStateBadge } from "@/components/credits/order-state-badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatDateTimeUtc } from "@/lib/format";
import type { CreditOrderState } from "@/services/credits";

interface CreditOrderRow {
  id: string;
  createdAt: string;
  packageName: string;
  creditCount: number;
  state: CreditOrderState;
  buyerName?: string | null;
}

interface CreditOrdersTableProps {
  orders: CreditOrderRow[];
  showBuyer: boolean;
  empty: boolean;
}

function CreditOrdersTable({ orders, showBuyer, empty }: CreditOrdersTableProps) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Data (UTC)</TableHead>
          <TableHead>Pacote</TableHead>
          <TableHead>Créditos</TableHead>
          {showBuyer ? <TableHead>Comprado por</TableHead> : null}
          <TableHead>Forma</TableHead>
          <TableHead>Estado</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {orders.map((order) => (
          <TableRow key={order.id}>
            <TableCell>{formatDateTimeUtc(order.createdAt)}</TableCell>
            <TableCell>{order.packageName}</TableCell>
            <TableCell>{order.creditCount}</TableCell>
            {showBuyer ? <TableCell>{order.buyerName ?? "—"}</TableCell> : null}
            <TableCell>—</TableCell>
            <TableCell>
              <OrderStateBadge state={order.state} />
            </TableCell>
          </TableRow>
        ))}
        {empty ? (
          <TableRow>
            <TableCell colSpan={showBuyer ? 6 : 5}>
              Nenhuma compra ainda.
            </TableCell>
          </TableRow>
        ) : null}
      </TableBody>
    </Table>
  );
}

export { CreditOrdersTable };
