import { http } from "@/lib/http";

export type RecordStatus =
  "queued" | "in_progress" | "completed" | "failed" | "cancelled";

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

export type NewRecord = { kind: RecordKind; title: string; url: string };

export type CaptureStatus = {
  id: string;
  title: string;
  url: string;
  kind: RecordKind;
  status: RecordStatus;
  startedAt: string;
  finishedAt: string | null;
};

export async function getCapture(id: string): Promise<CaptureStatus> {
  const { data } = await http.get<CaptureStatus>(`/captures/${id}`);
  return data;
}

export async function startRecord(
  input: NewRecord,
): Promise<{ id: string; status: RecordStatus }> {
  // Waits for the server browser to open the page.
  const { data } = await http.post<{ id: string; status: RecordStatus }>(
    "/captures",
    input,
  );
  return data;
}

export async function concludeRecord(id: string): Promise<void> {
  await http.post(`/captures/${id}/conclude`);
}

export async function cancelRecord(id: string): Promise<void> {
  await http.post(`/captures/${id}/cancel`);
}
