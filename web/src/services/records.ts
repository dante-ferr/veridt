import { http } from "@/lib/http";

export type RecordStatus =
  | "queued"
  | "in_progress"
  | "completed"
  | "failed"
  | "cancelled";

export type RecordListItem = {
  id: string;
  title: string;
  status: RecordStatus;
  startedAt: string;
  finishedAt: string | null;
};

export type RecordPage = {
  items: RecordListItem[];
  total: number;
  page: number;
  pageSize: number;
};

export async function listRecords(page: number): Promise<RecordPage> {
  const { data } = await http.get<RecordPage>("/records", {
    params: { page },
  });
  return data;
}
