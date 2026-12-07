export function parseNextPath(value: string | null): string | null {
  if (!value || !value.startsWith("/")) return null;
  if (value.startsWith("//") || value.startsWith("/\\")) return null;
  return value;
}

export function loginPathWithNext(target: string): string {
  return `/login?next=${encodeURIComponent(target)}`;
}
