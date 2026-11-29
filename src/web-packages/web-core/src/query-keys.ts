/** The part of a generated query key that names the operation and the service it is asked of */
export type OperationKey = { _id: string; baseURL?: unknown }

/**
 * Every cached query of one generated operation, whatever its parameters: the partial key
 * ({ _id, baseURL }) that matches them all, taken from the operation's own key builder so the
 * name is never typed by hand. For refreshing an operation whose builder needs parameters,
 * e.g. `invalidateQueries({ queryKey: allOf(getTicketQueryKey) })`.
 */
export function allOf<K extends OperationKey>(builder: (options: never) => readonly [K]): [OperationKey] {
  // The builder only copies what it is given; with nothing given it is the operation and its service
  const [key] = builder({} as never)
  return [{ _id: key._id, baseURL: key.baseURL }]
}

/**
 * The key a hand-written infinite query of a generated operation goes under: the operation's own
 * key, marked infinite the way the generated infinite builders mark theirs. Refreshing the operation
 * (`allOf`) refreshes it too, and it never shares a cache entry with the operation's plain query.
 */
export function infiniteOf<K extends OperationKey>(key: readonly [K]): [K & { _infinite: true }] {
  return [{ ...key[0], _infinite: true }]
}

/**
 * The key for something read beside a generated operation by hand (another endpoint about the same
 * thing): the operation's own key with a `part` naming what it is. Refreshing the operation
 * (`allOf`, or the same parameters) refreshes it too, without sharing the operation's cache entry.
 */
export function partOf<K extends OperationKey, P extends string>(key: readonly [K], part: P): [K & { part: P }] {
  return [{ ...key[0], part }]
}
