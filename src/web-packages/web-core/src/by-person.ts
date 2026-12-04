type Line = { customerName?: string | null; total?: number | string | null }

export type PersonGroup<L> = {
  /** Whose lines these are; null for the lines no one's name is on */
  name: string | null
  lines: L[]
  total: number
}

/**
 * How a receipt says whose each line is, said once rather than on every line. One person on the
 * bill (a delivery, a guest's own order): their name once, at the head, and none on the lines.
 * Several (a table shared): the lines under each one's name, in the order they first ordered,
 * with what their part comes to; the lines no one's name is on last. No names at all: neither.
 */
export function byPerson<L extends Line>(lines: L[]): { single: string | null; groups: PersonGroup<L>[] | null } {
  const order: (string | null)[] = []
  const byName = new Map<string | null, L[]>()
  for (const line of lines) {
    const name = line.customerName?.trim() || null
    if (!byName.has(name)) {
      byName.set(name, [])
      order.push(name)
    }
    byName.get(name)!.push(line)
  }
  const names = order.filter((n): n is string => n !== null)
  if (names.length === 0) return { single: null, groups: null }
  if (names.length === 1) return { single: names[0], groups: null }
  // The unnamed lines (a delivery fee, an item rung up for the table) after everyone's own
  const sorted = [...names, ...(byName.has(null) ? [null] : [])]
  return {
    single: null,
    groups: sorted.map((name) => {
      const own = byName.get(name)!
      return { name, lines: own, total: own.reduce((sum, l) => sum + Number(l.total ?? 0), 0) }
    }),
  }
}
