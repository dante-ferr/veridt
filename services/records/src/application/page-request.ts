import type { PageRequest } from './record-store'

export const maxPageSize = 100

// null: invalid input.
export function readPageRequest(page: string | undefined, pageSize: string | undefined): PageRequest | null {
  const request = { page: Number(page ?? 1), pageSize: Number(pageSize ?? 20) }
  const valid = (value: number, max: number) => Number.isInteger(value) && value >= 1 && value <= max
  return valid(request.page, 1_000_000) && valid(request.pageSize, maxPageSize) ? request : null
}
