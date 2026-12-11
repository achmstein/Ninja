/**
 * A Deleted list emptied by hand: each row removed for good one after the
 * other, so one the server refuses does not stop the rest. Says how many went.
 */
export async function purgeEach(ids: number[], purgeOne: (id: number) => Promise<unknown>): Promise<number> {
  let done = 0
  for (const id of ids) {
    try {
      await purgeOne(id)
      done++
    } catch {
      // counted by what is left in the list
    }
  }
  return done
}
