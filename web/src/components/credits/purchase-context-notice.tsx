import { Text } from "@/components/ui/text";

interface PurchaseContextNoticeProps {
  organizationName: string | null;
}

function PurchaseContextNotice({
  organizationName,
}: PurchaseContextNoticeProps) {
  return (
    <Text muted>
      Comprando para:{" "}
      <strong className="font-semibold text-ink">
        {organizationName ?? "você (pessoal)"}
      </strong>
    </Text>
  );
}

export { PurchaseContextNotice };
