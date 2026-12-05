import { createQueryKeys } from "@lukemorales/query-key-factory";
import { listRecords } from "@/services/records";

export const recordKeys = createQueryKeys("records", {
  // The organization is part of the key so personal and shared lists never mix.
  list: (organizationId: string | null, page: number) => ({
    queryKey: [{ organizationId, page }],
    queryFn: () => listRecords(page),
  }),
});
