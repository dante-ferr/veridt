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

export type RecordKind = "screenshot" | "navigation_video";

export type RecordDetail = RecordListItem & {
  url: string;
  kind: RecordKind;
  authorName: string | null;
  manifestHash: string | null;
  imageCount: number;
  videoCount: number;
};

export async function getRecord(id: string): Promise<RecordDetail> {
  const { data } = await http.get<RecordDetail>(`/records/${id}`);
  return data;
}

export async function listRecords(page: number): Promise<RecordPage> {
  const { data } = await http.get<RecordPage>("/records", {
    params: { page },
  });
  return data;
}
