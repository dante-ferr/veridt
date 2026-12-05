export type Command =
  | { type: 'move'; x: number; y: number }
  | { type: 'press'; x: number; y: number; count: number }
  | { type: 'release'; x: number; y: number; count: number }
  | { type: 'scroll'; dx: number; dy: number }
  | { type: 'key'; key: string }
  | { type: 'text'; text: string }
  | { type: 'navigate'; url: string }
  | { type: 'back' }
  | { type: 'reload' }

export const viewport = { width: 1280, height: 720 }

export function parseCommand(raw: string): Command | null {
  let value: Record<string, unknown>
  try {
    value = JSON.parse(raw) as Record<string, unknown>
  } catch {
    return null
  }
  const { type, x, y, dx, dy, key, text, url, count } = value ?? {}
  const inside = within(x, 0, viewport.width) && within(y, 0, viewport.height)
  if (type === 'move' && inside) return { type, x: x as number, y: y as number }
  // count tells single, double and triple clicks apart.
  if ((type === 'press' || type === 'release') && inside && within(count, 1, 3)) return { type, x: x as number, y: y as number, count }
  if (type === 'scroll' && within(dx, -2000, 2000) && within(dy, -2000, 2000)) return { type, dx, dy }
  if (type === 'key' && typeof key === 'string' && key.length > 0 && key.length <= 30) return { type, key }
  if (type === 'text' && typeof text === 'string' && text.length > 0 && text.length <= 1000) return { type, text }
  if (type === 'navigate' && typeof url === 'string' && url.length <= 2000) return { type, url }
  if (type === 'back' || type === 'reload') return { type }
  return null
}

function within(value: unknown, min: number, max: number): value is number {
  return typeof value === 'number' && value >= min && value <= max
}
