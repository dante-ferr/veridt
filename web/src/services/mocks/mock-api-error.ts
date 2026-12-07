import { AxiosError, type AxiosResponse } from "axios";

export function mockApiError(status: number, code: string): AxiosError {
  const response = {
    status,
    statusText: code,
    data: { error: code },
    headers: {},
    config: {},
  } as AxiosResponse;
  return new AxiosError(code, String(status), undefined, undefined, response);
}
