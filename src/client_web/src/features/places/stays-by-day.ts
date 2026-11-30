import { type StayViewModel } from '@ninja/api/spaces'

/** When the stay's clock started (its making, before it ran) */
function startOf(stay: StayViewModel): Date | null {
  const raw = stay.startedAt ?? stay.createdAt
  return raw ? new Date(raw) : null
}

/**
 * Stays in runs by the business day they started on, in the order given (newest first). `dayOf`
 * says which business day a moment belongs to (one before the day's start hour is the day before);
 * a stay with no time comes under no day.
 */
export function staysByDay(
  stays: StayViewModel[],
  dayOf: (moment: Date) => Date
): Array<{ day: Date | null; stays: StayViewModel[] }> {
  const runs: Array<{ day: Date | null; stays: StayViewModel[] }> = []
  for (const stay of stays) {
    const start = startOf(stay)
    const day = start ? dayOf(start) : null
    const run = runs.at(-1)
    if (run && run.day?.getTime() === day?.getTime()) run.stays.push(stay)
    else runs.push({ day, stays: [stay] })
  }
  return runs
}
